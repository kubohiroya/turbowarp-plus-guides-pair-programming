// SPDX-License-Identifier: MPL-2.0
// Adapted from turbowarp-plus-guides-kamishibai-authoring/scripts/render-block-figures.mjs:
// copies scripts drawn by the real editor to static SVG that the story viewer accepts.
/** Runs in the editor page. */
export async function render(figure) {
    const NS = 'http://www.w3.org/2000/svg';
    const blocks = vm.editingTarget.blocks._blocks;
    const canvas = document.querySelector('.injectionDiv > svg.blocklySvg .blocklyBlockCanvas');
    // The caller resolves selectors to block IDs (scripts/guide.mjs).
    const find = (id, what) => {
        if (!blocks[id]) throw new Error(`No ${what}: ${id}`);
        return blocks[id];
    };
    // Some icons (dropdown arrows) are SVG files on the editor's site: read them once.
    const fetched = new Map();
    for (const image of canvas.querySelectorAll('image')) {
        const href = image.getAttribute('href') ?? image.getAttribute('xlink:href') ?? '';
        if (href.startsWith('data:') || fetched.has(href) || !/\.svg(\?|$)/.test(href)) continue;
        const response = await fetch(new URL(href, location.href));
        if (response.ok) fetched.set(href, await response.text());
    }
    const group = id => canvas.querySelector(`g[data-id="${CSS.escape(id)}"]`);
    const PROPS = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin',
        'font-family', 'font-size', 'font-weight', 'font-style', 'opacity', 'dominant-baseline', 'text-anchor', 'visibility'];
    const warnings = [];
    function copy(source, skip, parentStyle) {
        if (source.nodeType === 3) return document.createTextNode(source.textContent.replace(/\u00a0/g, ' '));
        if (source.nodeType !== 1) return null;
        const tag = source.localName;
        if (source.getAttribute?.('data-id') && skip.has(source.getAttribute('data-id'))) return null;
        if (['script', 'style', 'foreignObject', 'title', 'desc'].includes(tag)) return null;
        const style = source.ownerDocument === document ? getComputedStyle(source) : null;
        if (style?.display === 'none') return null;
        if (tag === 'image') {
            const href = source.getAttribute('href') ?? source.getAttribute('xlink:href') ?? '';
            const m = fetched.has(href) ? [href, ';text', fetched.get(href)] : href.match(/^data:image\/svg\+xml(;base64)?,(.*)$/s);
            if (!m) { warnings.push('Dropped a non-SVG image: ' + href.slice(0, 80) + ' in ' + source.closest('[data-id]')?.getAttribute('data-id')); return null; }
            const inner = new DOMParser().parseFromString(m[1] === ';text' ? m[2] : m[1] ? atob(m[2]) : decodeURIComponent(m[2]), 'image/svg+xml').documentElement;
            if (inner.localName !== 'svg') return null;
            const nested = copy(inner, skip, {});
            for (const name of ['x', 'y', 'width', 'height']) if (source.getAttribute(name)) nested.setAttribute(name, source.getAttribute(name));
            if (!inner.getAttribute('viewBox') && inner.getAttribute('width'))
                nested.setAttribute('viewBox', `0 0 ${parseFloat(inner.getAttribute('width'))} ${parseFloat(inner.getAttribute('height'))}`);
            if (!source.getAttribute('transform')) return nested;
            const wrap = document.createElementNS(NS, 'g');
            wrap.setAttribute('transform', source.getAttribute('transform'));
            wrap.append(nested);
            return wrap;
        }
        const element = document.createElementNS(NS, tag);
        for (const attribute of source.attributes) {
            const name = attribute.localName.toLowerCase(), value = attribute.value;
            if (['class', 'style', 'id', 'filter', 'src', 'mask', 'clip-path'].includes(name) || name.startsWith('on') || name.startsWith('data-') ||
                name.startsWith('aria-') || (name === 'href' && !value.startsWith('#')) || /url\(|@import/i.test(value)) continue;
            element.setAttribute(name === 'href' ? 'href' : attribute.name, value);
        }
        const own = {};
        if (style) for (const name of PROPS) {
            const value = style.getPropertyValue(name);
            own[name] = value;
            if (!value || /url\(/.test(value) || parentStyle[name] === value) continue;
            if (name === 'visibility' && value === 'visible' && !parentStyle[name]) continue;
            element.setAttribute(name, value);
        }
        for (const child of source.childNodes) {
            const copied = copy(child, skip, style ? own : parentStyle);
            if (copied) element.append(copied);
        }
        return element;
    }
    const layer = document.createElementNS(NS, 'g');
    const marks = [];
    let offset = 0, width = 0;
    const gap = 24;
    for (const part of figure.parts) {
        const block = part.script ? find(part.script, 'script') : find(part.block, 'block');
        // count: how many blocks of the stack to show, from this one down.
        let last = block;
        for (let i = 1; i < (part.count ?? 1) && last.next; i++) last = blocks[last.next];
        const cut = part.block && last.next;
        const skip = new Set(cut ? [cut] : []);
        const source = group(block.id);
        // The editor hides scripts that are scrolled out of view.
        for (const node of [source, ...source.querySelectorAll('g')]) if (node.style.display === 'none') node.style.display = '';
        const box = source.getBBox();
        if (skip.size) {
            const m = source.getCTM().inverse().multiply(group(cut).getCTM());
            // Measure what is left: the hidden blocks below may be wider.
            const below = group(cut), shown = below.style.display;
            below.style.display = 'none';
            box.width = source.getBBox().width;
            below.style.display = shown;
            box.height = m.f - box.y + 8;
        }
        const copied = copy(source, skip, {});
        if (!copied) throw new Error(`Cannot copy ${JSON.stringify(part)}: ${source.outerHTML.slice(0, 200)} display=${getComputedStyle(source).display}`);
        copied.setAttribute('transform', `translate(${-box.x},${offset - box.y})`);
        layer.append(copied);
        for (const selector of figure.highlight ?? []) {
            const hit = find(selector, 'highlight');
            let node = group(hit.id), inside = false;
            for (let p = node; p; p = p.parentNode) if (p === source) inside = true;
            if (!inside || [...skip].some(id => group(id)?.contains(node))) continue;
            const path = [...node.children].find(c => c.localName === 'path');
            const shape = path.getBBox();
            const matrix = source.getCTM().inverse().multiply(path.getCTM());
            const a = new DOMPoint(shape.x, shape.y).matrixTransform(matrix), b = new DOMPoint(shape.x + shape.width, shape.y + shape.height).matrixTransform(matrix);
            const isC = Object.keys(hit.inputs ?? {}).some(n => n.startsWith('SUBSTACK'));
            const h = isC ? Math.min(b.y - a.y, 48) : b.y - a.y;
            marks.push({x: a.x - box.x - 4, y: offset + a.y - box.y - 4, width: b.x - a.x + 8, height: h + 8,
                text: node.textContent.replace(/\s+/g, ' ').trim()});
        }
        offset += box.height + gap;
        width = Math.max(width, box.width);
    }
    if (marks.length !== (figure.highlight ?? []).length) throw new Error(`Only ${marks.length} of ${figure.highlight.length} highlights are inside the figure`);
    const pad = 10, w = Math.ceil(width + pad * 2), h = Math.ceil(offset - gap + pad * 2);
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('xmlns', NS); svg.setAttribute('width', w); svg.setAttribute('height', h);
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('role', 'img');
    const background = document.createElementNS(NS, 'rect');
    background.setAttribute('width', w); background.setAttribute('height', h); background.setAttribute('fill', '#f9f9f9');
    layer.setAttribute('transform', `translate(${pad},${pad})`);
    svg.append(background, layer);
    for (const mark of marks) {
        const rect = document.createElementNS(NS, 'rect');
        for (const [k, v] of Object.entries({x: mark.x + pad, y: mark.y + pad, width: mark.width, height: mark.height, rx: 8,
            fill: 'none', stroke: '#e5243b', 'stroke-width': 4})) rect.setAttribute(k, typeof v === 'number' ? Math.round(v * 10) / 10 : v);
        svg.append(rect);
    }
    if (warnings.length) throw new Error(warnings.join('; '));
    return {svg: new XMLSerializer().serializeToString(svg), width: w, height: h, marks: marks.map(m => m.text)};
}
