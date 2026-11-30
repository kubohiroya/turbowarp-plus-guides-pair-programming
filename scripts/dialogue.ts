export const expressions = ['Idle', 'Explain', 'Think', 'Surprise', 'Celebrate'] as const;
export type Expression = typeof expressions[number];
export type DialogueLine = readonly ['P' | 'M', string, Expression?, Expression?];
export type Actor = 'Pura' | 'Moko';

const actors = ['Pura', 'Moko'] as const;
const castX = {Pura: -135, Moko: 135};
const castY = -110;
const scale = 30;

export function actorPose(actor: Actor, expression: Expression) {
  return {[actor + '.show']: {skin: actor + expression, x: castX[actor], y: castY, scale}};
}

export function dialoguePose([speaker, , expression]: DialogueLine) {
  const actor = speaker === 'P' ? 'Pura' : 'Moko';
  return actorPose(actor, expression ?? (speaker === 'P' ? 'Explain' : 'Idle'));
}

export function reactionPose([speaker, , , reaction]: DialogueLine) {
  return reaction ? [actorPose(speaker === 'P' ? 'Moko' : 'Pura', reaction)] : [];
}

export function registerCast(add: (id: string, actor: Actor, file: string) => void) {
  for (const actor of actors) {
    for (const expression of expressions) {
      add(actor + expression, actor, 'assets/' + actor.toLowerCase() + '-' + expression.toLowerCase() + '.png');
    }
  }
}

export async function addExpressionCostumes<T>(
  actor: string,
  costumeFor: (name: string, center: [number, number], bitmapResolution: number) => Promise<T>
) {
  if (actor !== 'Pura' && actor !== 'Moko') return [];
  return Promise.all(expressions.slice(1).map(expression => costumeFor(actor + expression, [164, 149.875], 1)));
}
