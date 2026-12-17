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
    display:flex;
    flex-direction:column;
    width:300px;
    height:300px;
    border-radius: var(--m-radius-lg);
    background:
      radial-gradient(ellipse 60% 50% at 15% 15%, rgba(18, 140, 136, 0.85), transparent 70%),
      radial-gradient(ellipse 55% 45% at 85% 85%, rgba(130, 30, 170, 0.85), transparent 70%),
      linear-gradient(150deg, #03101f 0%, #0a5ab0 55%, #1d1d66 100%);
    box-shadow: var(--m-shadow-lg);
    color: #ffffff;
    text-shadow: 0 1px 8px rgba(0, 0, 0, 0.45);
    align-items:center;
    justify-content:center;
    font-size:20px;
    font-weight:bold;
  }
`;

export default css;