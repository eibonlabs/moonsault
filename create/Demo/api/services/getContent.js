/**
 * Registers the endpoint that lists the files in the app's assets/content folder.
 *
 * @param {object} app - The server's app, for registering routes (see the Backend Services wiki page).
 * @param {string} appName - The app's name; its routes start with /apps/APP_NAME.
 */
const start = (app, appName) => {
    console.log('attempting to start get content')

    /**
     * Lists the files in the app's assets/content folder.
     *
     * @endpoint GET /api/getContent
     * @response 200 {string[]} The file names, e.g. ["HelloWorld.md"].
     * @response 500 {object} The folder couldn't be read: { message }.
     */
    app.get(`/apps/${appName}/api/getContent`, (request, response) => {
        const path = require('path');
        const fs = require('fs');
        //joining path of directory 
        const directoryPath = path.join(__dirname, '../../assets/content/');


        //passsing directoryPath and callback function
        fs.readdir(directoryPath, function (err, files) {
            let fileList = [];

            //handling error
            if (err) {
                console.log('Unable to scan directory: ' + err);
                response.status(500).send({ message: 'The content folder could not be read' });
                return;
            }
            //listing all files using forEach
            files.forEach(function (file) {
                // Do whatever you want to do with the file
                console.log(file);
                fileList.push(file);
            });
            response.send(fileList);
        });
    });
};

module.exports = { start };