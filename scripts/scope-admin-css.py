"""Scope the admin workspace stylesheet under .admin-root.

The panel was authored as a standalone app, so it styles html, body, *, h1..h3,
p, a and button globally. Imported into the marketing app as-is it restyles the
whole site. This rewrites every selector to sit under .admin-root, turning the
document-level rules into rules on the wrapper element itself.

Run after copying a new build of the panel into src/admin/.
Usage: python3 scripts/scope-admin-css.py
"""
import os
import re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SCOPE = '.admin-root'
# Document-level selectors become the wrapper itself.
AS_WRAPPER = {'html', 'body', ':root', 'html, body', 'body, html'}


COMMENT = re.compile(r'/\*.*?\*/', re.S)


def scope_selector(raw: str) -> str:
    """Scope one selector list, carrying any leading comment through intact.

    Comments sit in the same buffer as the selector that follows them, so they
    have to be lifted out first: left in place they become part of the selector
    text and the scoped result is malformed.
    """
    comments = COMMENT.findall(raw)
    selector = COMMENT.sub(' ', raw).strip()
    prefix = ('\n'.join(comments) + '\n') if comments else ''
    if not selector:
        return prefix.rstrip('\n')
    return prefix + _scope_parts(selector)


def _scope_parts(selector: str) -> str:
    parts = [p.strip() for p in selector.split(',') if p.strip()]
    out = []
    for part in parts:
        if part.startswith('@') or part.startswith(SCOPE):
            out.append(part)
        elif part in AS_WRAPPER:
            out.append(SCOPE)
        elif part == '*':
            out.append(f'{SCOPE}, {SCOPE} *')
        elif part.startswith(':'):          # :where(), :is(), pseudo on root
            out.append(f'{SCOPE}{part}')
        else:
            out.append(f'{SCOPE} {part}')
    # collapse duplicates that the html/body merge can create
    seen, unique = set(), []
    for item in out:
        if item not in seen:
            seen.add(item)
            unique.append(item)
    return ', '.join(unique)


def transform(css: str) -> str:
    result = []
    i = 0
    depth_stack = []          # tracks at-rules we are inside
    buffer = ''
    while i < len(css):
        ch = css[i]
        if ch == '/' and css[i + 1:i + 2] == '*':          # comment
            end = css.find('*/', i)
            end = len(css) if end == -1 else end + 2
            if depth_stack and depth_stack[-1] in ('rule', 'raw'):
                result.append(css[i:end])      # inside a block: emit as-is
            else:
                buffer += css[i:end]           # before a selector: scope_selector lifts it
            i = end
            continue
        if ch == '{':
            selector = buffer.strip()
            buffer = ''
            stripped = selector.lstrip()
            if stripped.startswith('@'):
                name = stripped.split()[0].lower()
                # keyframe percentages and font descriptors must not be scoped
                nested = name in ('@media', '@supports', '@layer', '@container')
                depth_stack.append('nested' if nested else 'raw')
                result.append(selector + ' {')
            elif depth_stack and depth_stack[-1] == 'raw':
                depth_stack.append('raw')
                result.append(selector + ' {')
            else:
                depth_stack.append('rule')
                result.append(scope_selector(selector) + ' {')
            i += 1
            continue
        if ch == '}':
            result.append(buffer)
            buffer = ''
            if depth_stack:
                depth_stack.pop()
            result.append('}')
            i += 1
            continue
        buffer += ch
        i += 1
    result.append(buffer)
    return ''.join(result)


if __name__ == '__main__':
    for name in ('styles.css', 'enhancements.css'):
        path = os.path.join(ROOT, 'src', 'admin', name)
        css = open(path, encoding='utf-8').read()
        if SCOPE in css.split('\n')[0:5][0] if css else False:
            pass
        scoped = transform(css)
        open(path, 'w', encoding='utf-8').write(scoped)
        leaked = re.findall(r'(?m)^\s*(html|body|\*|h1|h2|h3|p|a|button)\s*[,{]', scoped)
        print(f'{name:<20} {len(css.splitlines()):>5} lines  '
              f'unscoped document selectors left: {len(leaked)}')
