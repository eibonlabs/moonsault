Open the web browser of your choice and navigate to [http://localhost:8080](http://localhost:8080).

A new copy of moonsault has no apps, so it shows a welcome screen:

![Welcome to moonsault: there's no app to show here yet](assets/welcome.png)

From here, click **Open moonsault create** to create your first application in the moonsault create GUI, or see [Creating an Application](Getting-Started-Creating-an-Application.md). **Create a desktop** makes a [desktop](Desktop.md) app called Desktop, which shows all of your apps together in windows, and makes it the default app (this button and moonsault create need the development server, `npm run start`). To look at finished apps first, [install one of the examples](Installing-an-Application.md).

If you already have an app created, you should see it displayed on your screen (this is the default app; see [Creating an Application](Getting-Started-Creating-an-Application.md) to change it):

![moonsault app](assets/418398138-8fa3376f-de55-40e2-ae17-591f7fd7e8e4.png)

## All Apps

Every app is also at its own address, `http://localhost:8080/apps/AppName/`. Go to [http://localhost:8080/apps/](http://localhost:8080/apps/) for a list of them all, with links. The list shows each app's title and description from its `index.html`, and marks the default app.

The list comes from the development server, and shows the apps it's serving: the built apps in `public/apps`, or `src/apps` with `npm run start:nobuild`. It isn't part of a [deployment](Deployment.md) of `public/`.
