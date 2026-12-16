# Web Forms

Ready form pages made with basic.js and OzdenUI: contact, appointment, order, feedback, support ticket, recruitment,
event registration. Each `.htm` file is a page of its own.

- Take the page nearest to your form and change its fields: a form is made by giving params to the components.
- A form page works in any web technology as an iframe (`contact-form-iframe.htm`).

## Sending the form to your e-mail

`service/send-form-mail.php` sends the form data as an e-mail with the same style as the forms.
Upload it to your server, write your address to `TO_EMAIL` and write the address of the service to the
`SERVICE_URL` constant of the form page. Nothing else is needed. (See `service/readme.md`)
