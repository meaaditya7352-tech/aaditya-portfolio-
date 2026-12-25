import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Heart,
  Instagram,
  Linkedin,
  Mail,
  MessageCircle,
  Phone,
  Send,
  X,
} from 'lucide-react';
import { ProfileData } from '../types/portfolio';
import {
  formatDisplayHandle,
  isPlaceholderValue,
  normalizeUrl,
} from '../data/defaultPortfolio';
import { CurvedUnderline, DrawnHeart, SparkleStar } from './Decorations';
import { DribbbleIcon } from './BrandIcons';

interface ContactSectionProps {
  data: ProfileData;
}

export const ContactSection: React.FC<ContactSectionProps> = ({ data }) => {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [draftCopied, setDraftCopied] = useState(false);
  const [formNotice, setFormNotice] = useState('');

  const hasEmail = !isPlaceholderValue(data.email);
  const hasPhone = !isPlaceholderValue(data.phone);

  const handleCopyEmail = async () => {
    if (!hasEmail) return;
    try {
      await navigator.clipboard.writeText(data.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handlePrepareMail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageBody.trim()) {
      setFormNotice('Please add a brief note about your project before sending.');
      return;
    }
    setFormNotice('');

    const subject = encodeURIComponent(
      `Portfolio Inquiry${senderName.trim() ? ` from ${senderName.trim()}` : ''}`
    );
    const bodyText = [
      senderName.trim() ? `Name: ${senderName.trim()}` : '',
      senderEmail.trim() ? `Reply Email: ${senderEmail.trim()}` : '',
      '',
      messageBody.trim(),
    ]
      .filter(Boolean)
      .join('\n');

    if (hasEmail) {
      const link = document.createElement('a');
      link.href = `mailto:${data.email}?subject=${subject}&body=${encodeURIComponent(bodyText)}`;
      link.click();
      setFormNotice('Opening your default email app with this draft ready to send.');
    } else {
      navigator.clipboard?.writeText(bodyText).catch(() => undefined);
      setDraftCopied(true);
      setFormNotice('Your message draft has been copied.');
      setTimeout(() => setDraftCopied(false), 2500);
    }
  };

  const handleCopyDraft = async () => {
    const draft = [
      hasEmail ? `To: ${data.email}` : '',
      senderName.trim() ? `From: ${senderName.trim()}` : '',
      senderEmail.trim() ? `Reply-to: ${senderEmail.trim()}` : '',
      '',
      messageBody.trim() || 'Hello! I would love to discuss a design project with you.',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(draft);
      setDraftCopied(true);
      setFormNotice('Message copied to clipboard.');
      setTimeout(() => setDraftCopied(false), 2200);
    } catch {
      setFormNotice('Select and copy your message above.');
    }
  };

  const contactLinks = [
    {
      key: 'email',
      label: hasEmail ? data.email : '[Your Email Address]',
      href: hasEmail ? `mailto:${data.email}` : '',
      icon: <Mail className="w-4 h-4" />,
    },
    ...(hasPhone
      ? [
          {
            key: 'phone',
            label: data.phone,
            href: `tel:${data.phone.replace(/\s+/g, '')}`,
            icon: <Phone className="w-4 h-4" />,
          },
          {
            key: 'whatsapp',
            label: 'WhatsApp Chat',
            href: `https://wa.me/${
              data.phone.replace(/\D+/g, '').length === 10
                ? `91${data.phone.replace(/\D+/g, '')}`
                : data.phone.replace(/\D+/g, '')
            }`,
            icon: <MessageCircle className="w-4 h-4" />,
          },
        ]
      : []),
    {
      key: 'instagram',
      label: formatDisplayHandle(data.socials.instagram, '[Your Instagram Link]'),
      href: data.socials.instagram ? normalizeUrl(data.socials.instagram) : '',
      icon: <Instagram className="w-4 h-4" />,
    },
    {
      key: 'linkedin',
      label: formatDisplayHandle(data.socials.linkedin, '[Your LinkedIn Link]'),
      href: data.socials.linkedin ? normalizeUrl(data.socials.linkedin) : '',
      icon: <Linkedin className="w-4 h-4" />,
    },
    ...(data.socials.dribbble
      ? [
          {
            key: 'dribbble',
            label: formatDisplayHandle(data.socials.dribbble, '[Your Dribbble Link]'),
            href: normalizeUrl(data.socials.dribbble),
            icon: <DribbbleIcon className="w-4 h-4" />,
          },
        ]
      : []),
  ];

  return (
    <section
      id="contact"
      className="pt-6 sm:pt-10 pb-12 sm:pb-16 px-4 sm:px-8 reveal-section"
      aria-labelledby="contact-heading"
    >
      <div className="max-w-[1200px] mx-auto relative overflow-hidden rounded-[28px] sm:rounded-[34px] portfolio-sheet border border-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-orange-500/18 blur-3xl"
        />
        <DrawnHeart
          color="#FB923C"
          className="pointer-events-none hidden sm:block absolute right-16 bottom-10 w-12 h-12 opacity-60"
        />
        <SparkleStar
          color="#FDBA74"
          className="pointer-events-none absolute right-10 top-10 w-5 h-5 animate-sparkle"
        />
        <SparkleStar
          color="#FCD34D"
          className="pointer-events-none hidden sm:block absolute left-[46%] bottom-[34%] w-4 h-4"
        />

        <div className="relative z-10 p-7 sm:p-12 lg:p-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-0 items-center">
          <div className="lg:col-span-7 lg:pr-12">
            <h2
              id="contact-heading"
              className="font-display font-extrabold tracking-tight leading-[1.04] text-white"
              style={{ fontSize: 'clamp(2.35rem, 5vw, 3.85rem)' }}
            >
              <div>Let&apos;s Work</div>
              <div className="text-orange-400">Together!</div>
            </h2>
            <CurvedUnderline className="w-52 sm:w-64 h-6 mt-2" color="#FB923C" />

            <p className="mt-5 text-[15px] sm:text-[17px] leading-relaxed text-white/75 max-w-[46ch]">
              Have a creative project in mind? Let&apos;s turn your ideas into something extraordinary.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-black text-sm font-bold hover:from-orange-400 hover:to-amber-400 transition-all duration-200 hover:-translate-y-0.5 shadow-[0_10px_28px_-10px_rgba(249,115,22,0.75)] whitespace-nowrap"
              >
                <Send className="w-4 h-4" />
                <span>Contact Me</span>
              </button>

              {hasEmail && (
                <>
                  <a
                    href={`mailto:${data.email}`}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/[0.08] text-white text-sm font-semibold border border-white/15 hover:bg-white/[0.15] transition-all duration-200 whitespace-nowrap"
                  >
                    <Mail className="w-4 h-4 text-orange-300" />
                    <span>Send Email</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex items-center gap-1.5 px-4 py-3 rounded-full text-sm font-semibold text-orange-300 hover:bg-white/[0.06] transition-colors whitespace-nowrap"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Email Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copy Email</span>
                      </>
                    )}
                  </button>
                </>
              )}
            </div>

            <div className="mt-10 flex items-center gap-2 text-xs font-bold tracking-[0.22em] uppercase text-white/75">
              <span>Thank You For Visiting</span>
              <Heart className="w-3.5 h-3.5 fill-orange-400 text-orange-400" />
            </div>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-white/12 lg:pl-12">
            <ul className="space-y-4">
              {contactLinks.map((item) => {
                const content = (
                  <span className="inline-flex items-center gap-3.5 text-sm sm:text-[15px] font-medium text-white/85 group-hover:text-orange-300 transition-colors">
                    <span className="w-10 h-10 rounded-full bg-orange-500/15 border border-orange-300/25 text-orange-300 group-hover:bg-orange-500 group-hover:text-black flex items-center justify-center shrink-0 transition-all duration-200 group-hover:scale-105">
                      {item.icon}
                    </span>
                    <span className="break-all sm:truncate sm:max-w-[290px]">
                      {item.label}
                    </span>
                  </span>
                );

                return (
                  <li key={item.key}>
                    {item.href ? (
                      <a
                        href={item.href}
                        target={item.key === 'email' || item.key === 'phone' ? undefined : '_blank'}
                        rel={item.key === 'email' || item.key === 'phone' ? undefined : 'noopener noreferrer'}
                        className="group inline-flex items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                      >
                        {content}
                      </a>
                    ) : (
                      <span className="group inline-flex items-center opacity-60">{content}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>

      {composerOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="inquiry-dialog-title"
            onClick={() => setComposerOpen(false)}
          >
          <div
            className="w-full max-w-lg rounded-[26px] bg-[#120E0D] border border-white/12 p-6 sm:p-8 shadow-[0_30px_80px_-16px_rgba(0,0,0,0.9)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h3
                  id="inquiry-dialog-title"
                  className="font-display text-2xl font-extrabold text-white"
                >
                  Start a Conversation
                </h3>
                <p className="mt-1 text-sm text-white/60">
                  Compose your inquiry below to send via email or copy directly.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Close message composer"
                className="w-9 h-9 rounded-full bg-white/10 text-white hover:bg-white/20 flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePrepareMail} className="space-y-4">
              <div>
                <label htmlFor="inquiry-name" className="block text-xs font-semibold text-white/90 mb-1.5">
                  Your Name
                </label>
                <input
                  id="inquiry-name"
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-orange-400"
                />
              </div>

              <div>
                <label htmlFor="inquiry-email" className="block text-xs font-semibold text-white/90 mb-1.5">
                  Your Email
                </label>
                <input
                  id="inquiry-email"
                  type="email"
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-orange-400"
                />
              </div>

              <div>
                <label htmlFor="inquiry-message" className="block text-xs font-semibold text-white/90 mb-1.5">
                  Project Details
                </label>
                <textarea
                  id="inquiry-message"
                  rows={4}
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                  placeholder="Tell me about your project, timeline, and design goals..."
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-orange-400 resize-y"
                />
              </div>

              {formNotice && (
                <p className="text-xs font-medium text-orange-200 bg-orange-500/15 border border-orange-400/25 px-3.5 py-2.5 rounded-xl">
                  {formNotice}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleCopyDraft}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-white/15 text-white text-sm font-semibold hover:bg-white/10 transition-colors"
                >
                  {draftCopied ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Message</span>
                    </>
                  )}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-black text-sm font-bold hover:from-orange-400 hover:to-amber-400 transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>Open in Email</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
          document.body
        )}
    </section>
  );
};
