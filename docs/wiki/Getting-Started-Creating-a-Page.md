There are two ways to create a page; through the GUI and through the command line.

## Creating a Page through the GUI

1. If your server isn't already started, start the server by running `npm run start` in the terminal.
2. In your browser, go to `http://localhost:8080/create`.
3. Choose the app, open its **Pages** tab, and click the `Create a New Page` button below the list.
![6  Component Done](assets/418397061-f58dfd8d-5c80-4df1-8383-dd38c1674d7f.png)
4. Enter a name for your page and click the `Create` button.
![4  Name Page](assets/418397075-01db90e0-d765-48b0-8509-38ed2d73191b.png)
5. Moonsault create will confirm that the page was created.
![5  Confirm Page Create](assets/418397151-7b22f230-c806-49e0-a138-53bf68d72ec6.png)
6. Your new page should appear in the list in the **Pages** tab, with a preview of it. Click it to open the page in the **Preview** tab. After you change the app's code, click **Refresh Previews**. (The preview has no URL parameters, so a page that needs some shows what it does without them.)
![6  Page Done](assets/418397228-67af067a-b90b-463c-86f6-e692a00eadbd.png)
7. Pages are automatically added to `routes.js`, and the confirmation tells you the page's route. For example, a page named `TestPage` gets the route `#/test-page`, so you can go to `http://localhost:8080/#/test-page`.

## Creating a Page Through the Command Line

Creating a page can be done through the moonsault create command line application such as Powershell, Bash, Terminal, etc. 

Switch to the directory you unzipped moonsault to, and run the following command:  
`node create`.

You'll be presented with a list of options. Choose `5. Create a new page.` by typing in `5` and pressing Enter.

![create-page](assets/416012103-8a7f47db-4e46-42c8-bd02-7997616b9bb8.png)

Next, you'll be asked to select your application. For this example, we'll select the application TestApp. Type in `1`, and press Enter.

![create-page-app](assets/416012141-d48c8fd5-bd9e-4156-a80f-e99983213647.png)

**Something to keep in mind is that pages are web components.**

After this, you'll be asked to name your new page. The directory names for pages are typically CapitalCase, while the actual page (component) name will be kebab-case. This is a [requirement](https://developer.mozilla.org/en-US/docs/Web/API/CustomElementRegistry/define#valid_custom_element_names) of custom HTML elements.

Type in `TestPage` and press `Enter`.

![create-page-name](assets/416012152-d34af740-4e22-4bab-908e-57744359d512.png)

The page will be added to your application, and you will see a message that says `Page TestPage (<p-test-page>) created! Its route is #/test-page.` Press `Enter` to continue. That takes you back to the main menu.

![create-page-done](assets/416012169-12af22ca-9f1c-4ad9-afd5-ae015e5b0dfb.png)

Choose `9. Quit` by typing in `9` and pressing Enter.
![moonsault-create-done](assets/415807606-09e79ed8-d15a-4508-8bce-9b1b75d761ec.png)

If the server is not already started, run `npm run start`, and then in your browser, go to `http://localhost:8080/#/test-page`.

**Naming rules:** names must start with a letter and can only contain letters and numbers (for example `TestApp`, `MyComponent`, or `Page2`). Spaces are removed automatically. The element name is made from the name with words separated by `-`: `TestComponent` becomes `c-test-component`, and `TestPage` becomes `p-test-page` with the route `#/test-page`. See [Naming](Application-Components-and-Pages.md#naming).

Or, as one command: `node create page TestApp TestPage`.
