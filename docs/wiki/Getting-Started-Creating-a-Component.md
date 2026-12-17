There are two ways to create a component; through the GUI and through the command line.

## Creating a Component Through the GUI

1. If your server isn't already started, start the server by running `npm run start` in the terminal.
2. In your browser, go to `http://localhost:8080/create`.
3. Choose the app, open its **Components** tab, and click the `Create a New Component` button below the list.
![6  Done](assets/418396393-88fa48cc-9e46-4c38-9021-9cf5e2351a50.png)
4. Enter a name for your component and click the `Create` button.
![4  Name Component](assets/418396622-48fde55e-c87f-45b0-8b29-c9574bfc76e9.png)
5. Moonsault create will confirm that the component was created.
![5  Confirm Component Creation](assets/418396730-25d3b1f1-3219-4511-b954-48a6b7daddee.png)
6. Your new component should appear in the list in the **Components** tab, with a preview of it.

The previews are pictures of each component, taken from the first page of the app that shows it. A component that no page shows yet is shown by itself; if it has nothing to show without a page, the preview says so. After you change the app's code, click **Refresh Previews**.
![6  Component Done](assets/418396802-6aad75f8-80a5-4757-ba7f-af4ffe501c20.png)
7. See [Adding a Component to a Page](Adding--A-Component-to-a-Page.md) for instructions on how to add component to a page.

## Creating a Component Through the Command Line

Creating a component can also be done through the moonsault create command line application such as Powershell, Bash, Terminal, etc. 

Switch to the directory you unzipped moonsault to, and run the following command:  
`node create`.

You'll be presented with a list of options. Choose `4. Create a new component.` by typing in `4` and pressing Enter.

![create-component](assets/416004095-34f1bcb6-da01-460d-aac4-fef5f2234660.png)

Next, you'll be asked to select your application. For this example, we'll select the application TestApp. Type in `1`, and press Enter.

![create-component-select-app](assets/416004005-30fc1545-e21c-4f61-8abf-411071592cd1.png)

After this, you'll be asked to name your new component. The directory names for components are typically CapitalCase, while the actual component name will be kebab-case. This is a [requirement](https://developer.mozilla.org/en-US/docs/Web/API/CustomElementRegistry/define#valid_custom_element_names) of custom HTML elements.

Type in `TestComponent` and press `Enter`.

![create-component-name](assets/416004205-e0123b9e-d270-40f4-b290-5a8ad1fb09f0.png)

The component will be added to your application, and you will see a message that says `Component TestComponent (<c-test-component>) created!` Press `Enter` to go back to the main menu.

![create-component-done](assets/416004628-8b1cca0d-07e0-45c7-b830-bdde178d336f.png)

Choose `9. Quit` by typing in `9` and pressing Enter.
![moonsault-create-done](assets/415807606-09e79ed8-d15a-4508-8bce-9b1b75d761ec.png)

See [Adding a Component to a Page](Adding--A-Component-to-a-Page.md) for instructions on how to add component to a page.

**Naming rules:** names must start with a letter and can only contain letters and numbers (for example `TestApp`, `MyComponent`, or `Page2`). Spaces are removed automatically. The element name is made from the name with words separated by `-`: `TestComponent` becomes `c-test-component`, and `TestPage` becomes `p-test-page` with the route `#/test-page`. See [Naming](Application-Components-and-Pages.md#naming).

Or, as one command: `node create component TestApp TestComponent`.
