const css = `
c-todo-stats {
  display: block;
  padding: var(--m-space-2) var(--m-space-5);
  border-top: 1px solid var(--m-border);
  background: var(--m-surface);
  color: var(--m-text-muted);
  font-size: var(--m-font-size-sm);
}

c-todo-stats .stats {
  display: flex;
  gap: 16px;
}

c-todo-stats .all-done {
  color: var(--m-success);
}
`;

export default css;
