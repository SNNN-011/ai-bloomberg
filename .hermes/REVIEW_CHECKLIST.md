# Code Review Checklist — AI Bloomberg

Use this checklist when reviewing code changes.

## Syntax & Structure
- [ ] JSX/JS is syntactically valid
- [ ] All imports resolve to existing files
- [ ] No circular dependencies
- [ ] Component names are PascalCase
- [ ] Hook names start with `use`
- [ ] File names match component/hook names

## Functionality
- [ ] Code does what PROGRESS.json task description says
- [ ] Edge cases handled (empty data, null, undefined, 0 items)
- [ ] Network errors handled (try/catch, error states)
- [ ] Loading states present where needed
- [ ] No hardcoded values that should be configurable

## Design & Style
- [ ] Dark theme: slate-950 bg, cyan-500 accents, slate-200/400 text
- [ ] Tailwind utility classes (no inline styles unless necessary)
- [ ] Responsive: works on mobile (check lg: breakpoints)
- [ ] Matches Bloomberg terminal aesthetic
- [ ] Typography: Inter for UI, font-mono for terminal sections
- [ ] No generic AI slop (rounded-full everywhere, shadow-sm generik)

## Performance
- [ ] No unnecessary re-renders (missing deps in useEffect/useMemo)
- [ ] Expensive computations memoized
- [ ] Large lists handled (virtualization or pagination)
- [ ] No memory leaks (cleanup in useEffect return)
- [ ] Images optimized (if any)

## Data Sources
- [ ] API endpoints are currently active (not dead services)
- [ ] Error handling for API failures
- [ ] Rate limiting considered
- [ ] Cache strategy appropriate (TTL, invalidation)
- [ ] Fallback sources where possible

## Security
- [ ] No dangerouslySetInnerHTML without sanitization
- [ ] External links have rel="noopener noreferrer"
- [ ] No secrets in client-side code
- [ ] User input sanitized before display

## Verdict
- **PASS**: All critical checks pass. Minor issues acceptable.
- **FAIL**: Any critical issue. Must list specific fix instructions.
