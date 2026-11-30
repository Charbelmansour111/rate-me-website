import { createElement, Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';

/**
 * A drawing frozen to markup (WEBSITE 37): the SVG's own element stays React's, everything inside
 * it is one string. React then skips its insides as the page hydrates: on a phone, hydrating every
 * path and circle of the site's drawings was a large part of its longest task. For drawings only:
 * plain elements and components without hooks, no handlers, refs or ids from React.
 */
export function frozen(el: ReactElement<{ children?: ReactNode }>) {
  const { children, ...props } = el.props;
  return createElement(el.type, {
    ...props,
    key: el.key,
    dangerouslySetInnerHTML: { __html: markup(children) },
  });
}

/** SVG attributes that keep their capitals; every other camelCase name is written with dashes. */
const CASED = new Set([
  'viewBox',
  'preserveAspectRatio',
  'gradientUnits',
  'gradientTransform',
  'patternUnits',
  'patternContentUnits',
  'patternTransform',
  'markerWidth',
  'markerHeight',
  'markerUnits',
  'refX',
  'refY',
  'pathLength',
  'stdDeviation',
  'textLength',
  'lengthAdjust',
  'spreadMethod',
  'startOffset',
  'clipPathUnits',
  'maskUnits',
  'maskContentUnits',
  'filterUnits',
  'primitiveUnits',
]);
const NAMES: Record<string, string> = {
  className: 'class',
  htmlFor: 'for',
  xlinkHref: 'xlink:href',
};

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const attribute = (name: string) =>
  NAMES[name] ??
  (name.startsWith('data-') || name.startsWith('aria-') || CASED.has(name)
    ? name
    : name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`));

const style = (value: Record<string, string | number>) =>
  Object.entries(value)
    .map(([k, v]) => `${k.startsWith('--') ? k : attribute(k)}:${v}`)
    .join(';');

export function markup(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return escape(String(node));
  if (Array.isArray(node)) return node.map(markup).join('');
  if (!isValidElement<Record<string, unknown>>(node)) {
    throw new Error('frozen: only elements, text and arrays');
  }
  const { type, props } = node;
  if (type === Fragment) return markup(props.children as ReactNode);
  if (typeof type === 'function') {
    return markup((type as (p: Record<string, unknown>) => ReactNode)(props));
  }
  if (typeof type !== 'string') throw new Error('frozen: only plain elements and components');
  let attrs = '';
  for (const [name, value] of Object.entries(props)) {
    if (name === 'children' || value === null || value === undefined || value === false) continue;
    if (typeof value === 'function') throw new Error(`frozen: no handlers (${name})`);
    const text =
      name === 'style'
        ? style(value as Record<string, string | number>)
        : value === true && !name.startsWith('data-') && !name.startsWith('aria-')
          ? ''
          : String(value);
    attrs += ` ${attribute(name)}="${escape(text)}"`;
  }
  return `<${type}${attrs}>${markup(props.children as ReactNode)}</${type}>`;
}
