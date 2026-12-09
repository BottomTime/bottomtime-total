import { SendMailOptions, Transporter, createTransport } from 'nodemailer';
import SMTPTransport from 'nodemailer/lib/smtp-transport';

import { createMailClient } from '../../src/service/email';

describe('Nodemailer Client', () => {
  it('Will send an email message correctly', async () => {
    const from = 'us@bottomti.me';
    const replyTo = 'donotreply@bottomti.me';
    const to = ['greg@email.net', 'Brad <brad@email.org>'];
    const cc = 'admin@some-isp.org';
    const bcc = 'spy-stuff@nsa.gov';
    const subject = 'Important Email';
    const body =
      '<html><head><title>Hi!</title></head><body><p>What is up?</p></body></html>';

    const sendMail = jest
      .fn<Promise<SMTPTransport.SentMessageInfo>, [SendMailOptions]>()
      .mockResolvedValue({} as SMTPTransport.SentMessageInfo);
    const transport = {
      sendMail,
    } as unknown as Transporter<SMTPTransport.SentMessageInfo>;

    const client = createMailClient(transport, from, replyTo);
    await client.sendMail({ to, cc, bcc }, subject, body);

    expect(sendMail).toHaveBeenCalledWith({
      from,
      replyTo,
      bcc: 'spy-stuff@nsa.gov',
      cc: 'admin@some-isp.org',
      html: '<html><head><title>Hi!</title></head><body><p>What is up?</p></body></html>',
      subject: 'Important Email',
      to: ['greg@email.net', 'Brad <brad@email.org>'],
    });
  });

  it('will ping the SMTP host', async () => {
    const from = 'us@bottomti.me';
    const replyTo = 'donotreply@bottomti.me';
    const transport = createTransport({
      host: 'smtp.mail.org',
    });
    const spy = jest.spyOn(transport, 'verify').mockResolvedValue(true);
    const client = createMailClient(transport, from, replyTo);

    await client.ping();

    expect(spy).toHaveBeenCalled();
  });
});
