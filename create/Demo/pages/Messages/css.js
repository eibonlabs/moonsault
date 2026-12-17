const css = `
  p-messages .messages-form {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  p-messages .messages-form[hidden],
  p-messages p[hidden] {
    display: none;
  }

  p-messages .messages-list {
    padding-left: 18px;
  }

  p-messages .messages-list .from {
    font-weight: var(--m-font-weight-strong);
    margin-right: 6px;
    color: var(--m-accent);
  }
`;

export default css;
