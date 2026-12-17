const css = `
c-todo-item .todo-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 0px;
}

c-todo-item label {
  flex: 1;
}

c-todo-item[data-done="true"] .title {
  text-decoration: line-through;
  color: var(--m-text-faint);
}
`;

export default css;
