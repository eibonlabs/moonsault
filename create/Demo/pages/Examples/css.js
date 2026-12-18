const css = `
  p-examples {
    display:flex;
    flex-direction:column;
    gap:20px;
  }
  
  p-examples h3 {
    font-size: var(--m-font-size-xl);
  }

  p-examples h4 {
    font-size: var(--m-font-size-lg);
  }

  /* kept in CSS rather than an inline style attribute, so it works with a strict Content Security Policy */
  p-examples .look-at-cursor-card {
    display: flex;
    flex-direction: column;
    width: 300px;
    height: 300px;
    border: 1px solid var(--m-border);
    border-radius: var(--m-radius-lg);
    background: var(--m-gradient-accent);
    box-shadow: var(--m-shadow-lg);
    color: var(--m-on-accent);
    align-items: center;
    justify-content: center;
    font-size: var(--m-font-size-xl);
    font-weight: var(--m-font-weight-strong);
  }
`;

export default css;