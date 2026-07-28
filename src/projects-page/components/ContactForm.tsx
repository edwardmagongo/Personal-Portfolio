import { useState } from 'react';
import type { FormEvent } from 'react';
import { PROFILE } from '../data/profile';
import '../stage/stage.css';

/** Public form endpoint (Formspree `https://formspree.io/f/<id>`, Web3Forms
 *  `https://api.web3forms.com/submit`, or anything else accepting a JSON POST).
 *  Deliberately a *public* identifier: this is a static site, so anything in
 *  here ships to the browser. Never put a secret API key in this variable. */
const ENDPOINT = import.meta.env.VITE_CONTACT_ENDPOINT as string | undefined;

/** Web3Forms needs its access key in the body; harmless for other providers. */
const ACCESS_KEY = import.meta.env.VITE_CONTACT_ACCESS_KEY as string | undefined;

type Status = 'idle' | 'submitting' | 'success' | 'error';

export default function ContactForm() {
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;

    // Bots fill hidden fields; humans don't. Silently pretend success.
    if (data._gotcha) {
      setStatus('success');
      return;
    }
    delete data._gotcha;

    if (!ENDPOINT) {
      setStatus('error');
      setError('Form endpoint not configured.');
      return;
    }

    setStatus('submitting');
    setError(null);

    try {
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(
          ACCESS_KEY ? { ...data, access_key: ACCESS_KEY } : data
        ),
      });

      if (!response.ok) throw new Error(`Request failed (${response.status})`);

      setStatus('success');
      form.reset();
    } catch (cause) {
      setStatus('error');
      setError(cause instanceof Error ? cause.message : 'Something went wrong.');
    }
  }

  if (status === 'success') {
    return (
      <div className="stage-contact-sent">
        <p className="stage-contact-sent-title">Message sent.</p>
        <p className="stage-contact-sent-body">
          Thanks — I’ll get back to you shortly.
        </p>
      </div>
    );
  }

  return (
    <form className="stage-contact-form" onSubmit={handleSubmit} noValidate={false}>
      <div className="stage-field-row">
        <label className="stage-field">
          <span className="stage-field-label">Name</span>
          <input
            className="stage-input"
            type="text"
            name="name"
            required
            autoComplete="name"
            placeholder="Your name"
          />
        </label>

        <label className="stage-field">
          <span className="stage-field-label">Email</span>
          <input
            className="stage-input"
            type="email"
            name="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
          />
        </label>
      </div>

      <label className="stage-field">
        <span className="stage-field-label">Message</span>
        <textarea
          className="stage-input stage-textarea"
          name="message"
          required
          rows={4}
          placeholder="What are you building?"
        />
      </label>

      {/* Honeypot — visually hidden, never focusable. */}
      <input
        className="stage-honeypot"
        type="text"
        name="_gotcha"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
      />

      <div className="stage-contact-actions">
        <button
          className="stage-submit"
          type="submit"
          disabled={status === 'submitting'}
        >
          {status === 'submitting' ? 'Sending' : 'Send message'}
          <span aria-hidden className="stage-submit-dot" />
        </button>

        <a className="stage-contact-mail" href={`mailto:${PROFILE.email}`}>
          or email directly
        </a>
      </div>

      {status === 'error' && (
        <p className="stage-contact-error" role="alert">
          {error === 'Form endpoint not configured.' ? (
            <>
              Form isn’t connected yet — email{' '}
              <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a> instead.
            </>
          ) : (
            <>
              Couldn’t send ({error}). Email{' '}
              <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a> instead.
            </>
          )}
        </p>
      )}
    </form>
  );
}
