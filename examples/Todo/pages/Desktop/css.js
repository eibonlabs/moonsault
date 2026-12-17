const css = `
  p-desktop .desktop-tools {
    display: flex;
    gap: 8px;
    margin-bottom: 8px;
  }

  p-desktop .desktop-frame {
    display: flex;
    flex-direction: column;
    height: calc(100vh - 260px);
    min-height: 320px;
    border: 1px solid var(--m-border);
    border-radius: var(--m-radius-lg);
    overflow: hidden;
    box-shadow: var(--m-shadow);
  }

  p-desktop m-desktop {
    flex: 1;
    background: var(--m-backdrop);
  }

  p-desktop .desktop-note {
    padding: 8px 12px;
  }
`;

export default css;
