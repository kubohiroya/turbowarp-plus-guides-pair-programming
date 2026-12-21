// SPDX-License-Identifier: MPL-2.0
// Shared authoring helpers; lesson text and exercises stay in their owning course.
import assert from 'node:assert/strict';
export interface Block {opcode: string; inputs?: Record<string, unknown>; fields?: Record<string, unknown[]>;
    mutation?: Record<string, unknown>; shadow?: boolean; id?: string}
export const block = (opcode: string, inputs: Record<string, unknown> = {}, fields: Record<string, unknown[]> = {},
    extra: Partial<Block> = {}): Block => ({opcode, inputs, fields, ...extra});
/** Give a block a stable ID so a lesson line can point at it (`point: {block: id}`). */
export const named = (id: string, spec: Block): Block => ({...spec, id});

export class SpriteBuilder {
    target: any;
    private serial = 0;
    private prefix: string;
    constructor(id: string, title: string) {
        this.prefix = id;
        this.target = {isStage: false, name: '講座：' + title, variables: {}, lists: {}, broadcasts: {}, blocks: {}, comments: {},
            currentCostume: 0, costumes: [], sounds: [], volume: 100, visible: true, x: 0, y: 0,
            size: 35, direction: 90, draggable: false, rotationStyle: "don't rotate"};
    }
    private id(kind = 'block') {return this.prefix + '-' + kind + '-' + ++this.serial;}
    variable(name: string, value: number | string = 0) {
        const id = this.prefix + '-variable-' + name;
        this.target.variables[id] = [name, value]; return [name, id];
    }
    list(name: string) {
        const id = this.prefix + '-list-' + name;
        this.target.lists[id] = [name, []]; return [name, id];
    }
    message(name: string) {
        const id = this.prefix + '-message-' + name; this.target.broadcasts[id] = name; return [name, id];
    }
    read(name: string) {return block('data_variable', {}, {VARIABLE: [name, this.prefix + '-variable-' + name]});}
    set(name: string, value: unknown) {return block('data_setvariableto', {VALUE: value}, {VARIABLE: [name, this.prefix + '-variable-' + name]});}
    change(name: string, value: unknown) {return block('data_changevariableby', {VALUE: value}, {VARIABLE: [name, this.prefix + '-variable-' + name]});}
    add(name: string, value: unknown) {return block('data_addtolist', {ITEM: value}, {LIST: [name, this.prefix + '-list-' + name]});}
    clear(name: string) {return block('data_deletealloflist', {}, {LIST: [name, this.prefix + '-list-' + name]});}
    send(message: string[], wait = false) {return block(wait ? 'event_broadcastandwait' : 'event_broadcast', {BROADCAST_INPUT: {primitive: [11, ...message]}});}
    receive(message: string[]) {return block('event_whenbroadcastreceived', {}, {BROADCAST_OPTION: message});}
    key(value = 'g') {return block('event_whenkeypressed', {}, {KEY_OPTION: [value, null]});}
    say(value: unknown) {return block('looks_say', {MESSAGE: value});}
    argument(name: string) {return block('argument_reporter_string_number', {}, {VALUE: [name, null]});}
    procedure(name: string, args: string[], defaults: Array<string | number>, body: Block[], x = 420, y = 40,
        names: {definition?: string; inputs?: string[]} = {}) {
        assert.ok(!names.inputs || names.inputs.length === args.length, name + ': one input name per argument');
        const ids = names.inputs ?? args.map((_, i) => this.prefix + '-argument-' + name + '-' + i);
        const proccode = name + args.map(() => ' %s').join('');
        const mutation = {tagName: 'mutation', children: [], proccode, argumentids: JSON.stringify(ids), warp: 'false'};
        const prototype = block('procedures_prototype', Object.fromEntries(args.map((arg, i) => [ids[i], {...this.argument(arg), shadow: true}])), {},
            {shadow: true, mutation: {...mutation, argumentnames: JSON.stringify(args), argumentdefaults: JSON.stringify(defaults)}});
        const definition = block('procedures_definition', {custom_block: prototype});
        this.stack([names.definition ? named(names.definition, definition) : definition, ...body], x, y);
        return (...values: unknown[]) => block('procedures_call', Object.fromEntries(ids.map((id, i) => [id, values[i]])), {}, {mutation});
    }
    private compile(spec: Block, parent: string | null): string {
        const id = spec.id ?? this.id();
        assert.ok(!this.target.blocks[id], 'Duplicate block ID: ' + id);
        const result: any = {opcode: spec.opcode, next: null, parent, inputs: {}, fields: spec.fields || {}, shadow: !!spec.shadow, topLevel: parent === null};
        if (spec.mutation) result.mutation = spec.mutation;
        this.target.blocks[id] = result;
        for (const [name, value] of Object.entries(spec.inputs || {})) {
            if (Array.isArray(value)) {
                const first = this.sequence(value as Block[], id); if (first) result.inputs[name] = [2, first];
            } else if (value && typeof value === 'object' && 'primitive' in value) result.inputs[name] = [1, value.primitive];
            else if (value && typeof value === 'object' && 'opcode' in value) result.inputs[name] = [(value as Block).shadow ? 1 : 2, this.compile(value as Block, id)];
            else result.inputs[name] = [1, [typeof value === 'number' ? 4 : 10, String(value ?? '')]];
        }
        return id;
    }
    private sequence(specs: Block[], parent: string | null) {
        let first: string | null = null, previous = parent;
        for (const spec of specs) {
            const id = this.compile(spec, previous);
            if (first) this.target.blocks[previous!].next = id; else first = id;
            previous = id;
        }
        return first;
    }
    stack(specs: Block[], x = 30, y = 40) {
        const id = this.sequence(specs, null); if (id) Object.assign(this.target.blocks[id], {x, y}); return id;
    }
    note(text: string, bounds: {x: number; y: number; width: number; height: number}) {
        this.target.comments[this.id('note')] = {blockId: null, ...bounds, minimized: false, text};
    }
}

export const equals = (a: unknown, b: unknown) => block('operator_equals', {OPERAND1: a, OPERAND2: b});
export const plus = (a: unknown, b: unknown) => block('operator_add', {NUM1: a, NUM2: b});
export const times = (a: unknown, b: unknown) => block('operator_multiply', {NUM1: a, NUM2: b});
export const wait = (seconds: number) => block('control_wait', {DURATION: seconds});
export const repeat = (count: unknown, body: Block[]) => block('control_repeat', {TIMES: count, SUBSTACK: body});
export const when = (condition: unknown, body: Block[], otherwise?: Block[]) => block(otherwise ? 'control_if_else' : 'control_if',
    {CONDITION: condition, SUBSTACK: body, ...(otherwise ? {SUBSTACK2: otherwise} : {})});
export const clone = () => block('control_create_clone_of', {CLONE_OPTION: block('control_create_clone_of_menu', {}, {CLONE_OPTION: ['_myself_', null]}, {shadow: true})});
