Next, you'll need to create an application. (To start from a finished one, see [Installing an Application](Installing-an-Application.md).)

There are two ways to create an application; through the GUI and through the command line.

## Creating an App Through the GUI

1. If your server isn't already started, start the server by running `npm run start` in the terminal.
2. In your browser, go to `http://localhost:8080/create`.
3. Click the `Create a New App` button, below the list of apps.
![3  create app](assets/418395657-46a0388a-8b4d-4a81-b69b-30ac6257c464.png)
4. In the dialog, enter a name for your app (a letter, then letters and numbers only, such as `Orders`), and choose what it starts with: **A small app** (a home page, a header, and a footer), **An app with the demo** (also the example pages, components, and services; see [The Demo](#the-demo)), or **A desktop** (see [Desktop](Desktop.md)). Then click `Create`.
![4  Name App](assets/create-app-dialog.png)
5. Moonsault create will confirm that the app was created.
![5  Confirm App Create](assets/create-app-created.png)
6. Your new app is chosen in the list, and its **Preview** tab shows it. The buttons above the preview go back, go forward, and reload the app, and **View App** opens it in a new window at its own address (`http://localhost:8080/apps/APP_NAME/`).
![6  Done](assets/418395861-68d442ff-dce6-4c28-abf2-9ac9643673bf.png)
7. If this is the only app in the framework, it will automatically be made the default.
8. Go to `http://localhost:8080` to use your app!

## Creating an App Through the Command Line

Creating applications can also be done through the moonsault create command line application such as Powershell, Bash, Terminal, etc. 

Switch to the directory you unzipped moonsault to, and run the following command:  
`node create`.

You'll be presented with a list of options. Choose `1. Create an application.` by typing in `1` and pressing Enter.
![moonsault-create](assets/415782218-464a748f-3d66-43c3-93b3-6e855d52dc15.png)

Next, you'll be asked to name your application. For this example, we'll call the application TestApp. Type in `TestApp`, and press Enter.
![moonsault-create-testapp](assets/415782872-041f60c1-2cec-4ea8-9a1d-11a3418cda2c.png)

You'll be asked what the app starts with: `1` for a small app, `2` for [the demo](#the-demo) (also the example pages, components, and services), or `3` for [a desktop](Desktop.md). Type the number and press Enter, or just press Enter for a small app.

You should see that the application was created. You will then be asked if you want the app to be the default. Type `y` and then press Enter.
![moonsault-create-app-y](assets/415807282-ed6bf498-3075-49d8-8126-51a6d1813047.png)

Press Enter again, to go back to the main menu.

Choose `9. Quit` by typing in `9` and pressing Enter.
![moonsault-create-done](assets/415807606-09e79ed8-d15a-4508-8bce-9b1b75d761ec.png)

### Commands

Each menu choice is also a command, which is quicker and works in scripts:

```
node create app TestApp --default   # create TestApp and make it the default app
node create app Demo --demo         # create an app with the demo
node create app Desktop --desktop   # create a desktop that opens the other apps in windows
node create app Desktop --desktop --update   # bring an existing desktop up to date (see The Desktop)
node create install Todo            # install an example (see Installing an Application)
node create list                    # list the apps
node create check TestApp           # check the app (see Checking an Application)
node create help                    # all the commands
```

## The Demo

A new app is small: a Home page, an Error page, a header, and a footer. It builds and runs straight away, and there's nothing to delete before you start.

The demo adds example pages (Examples, Desktop with windows, Messages, About), components (HelloWorld, Markdown, BindingExample, PropUpdateExample, LookAtCursor, AnimateInView, TestRequest), and backend services (helloWorld, helloWorldWithParams, getContent). It's a good way to see each moonsault feature working. Many pages in this wiki use these examples. To follow them, create an app with the demo.

## The Desktop

A desktop app (`--desktop`, or "a desktop" in the menu and GUI) shows the site's other apps together, each in its own window, with a taskbar and a launcher. See [The Desktop](Desktop.md).

**Naming rules:** names must start with a letter and can only contain letters and numbers (for example `TestApp`, `MyComponent`, or `Page2`). Spaces are removed automatically.
