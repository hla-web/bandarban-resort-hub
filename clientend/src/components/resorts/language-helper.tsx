"use client";
import { useState } from 'react';
import { ArrowLeftRight, Copy, Languages, LoaderCircle, Volume2 } from 'lucide-react';

const languages = [
  { code: 'en', name: 'English' }, { code: 'bn', name: 'Bangla' }, { code: 'my', name: 'Burmese' },
  { code: 'hi', name: 'Hindi' }, { code: 'ar', name: 'Arabic' }, { code: 'zh-CN', name: 'Chinese' },
  { code: 'es', name: 'Spanish' }, { code: 'fr', name: 'French' }, { code: 'de', name: 'German' },
  { code: 'ja', name: 'Japanese' }, { code: 'ko', name: 'Korean' }, { code: 'it', name: 'Italian' },
];
const phrases = [
  ['Hello', 'হ্যালো'], ['Thank you', 'ধন্যবাদ'], ['How much does this cost?', 'এটার দাম কত?'],
  ['Where is the bathroom?', 'শৌচাগার কোথায়?'], ['Please help me', 'দয়া করে আমাকে সাহায্য করুন'],
  ['I need a guide', 'আমার একজন গাইড দরকার'], ['Is this place open?', 'এই জায়গাটি কি খোলা?'],
];

export default function LanguageHelper() {
  const [from, setFrom] = useState('en');
  const [to, setTo] = useState('bn');
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function translate(text = input, source = from) {
    if (!text.trim()) { setError('Enter a word or sentence to translate.'); return; }
    setBusy(true); setError(''); setOutput('');
    try {
      const params = new URLSearchParams({ q: text.trim(), langpair: `${source}|${to}` });
      const response = await fetch(`https://api.mymemory.translated.net/get?${params}`);
      if (!response.ok) throw new Error('The translation service is unavailable. Please try again.');
      const result = await response.json();
      const translated = result.responseData?.translatedText;
      if (result.responseStatus !== 200 || !translated) throw new Error('No translation was found for this language pair.');
      setOutput(translated);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Translation failed. Please try again.'); }
    finally { setBusy(false); }
  }
  function speak(text: string, code: string) {
    if (!('speechSynthesis' in window)) { setError('Spoken playback is not available in this browser.'); return; }
    const utterance = new SpeechSynthesisUtterance(text); utterance.lang = code === 'zh-CN' ? 'zh-CN' : code; window.speechSynthesis.speak(utterance);
  }
  return <div className="language-helper">
    <p>Translate a message for a guest, guide, or resort staff member. Translation is provided by MyMemory; review it before relying on it for important details.</p>
    <p className="language-community-note"><strong>Community languages:</strong> Marma, Chakma, Mro, and Tripura are distinct languages. This translator does not currently support them. Use the Bangla phrase cards below as a bridge, or ask a local speaker to confirm wording.</p>
    <div className="language-pair"><label>From<select value={from} onChange={event => setFrom(event.target.value)}>{languages.map(language => <option key={language.code} value={language.code}>{language.name}</option>)}</select></label><button type="button" className="icon-button" aria-label="Swap languages" onClick={() => { setFrom(to); setTo(from); setInput(output || input); setOutput(''); }}><ArrowLeftRight size={18}/></button><label>To<select value={to} onChange={event => setTo(event.target.value)}>{languages.map(language => <option key={language.code} value={language.code}>{language.name}</option>)}</select></label></div>
    <label className="language-input-label">Message<textarea value={input} maxLength={500} rows={4} placeholder="Type a message…" onChange={event => setInput(event.target.value)}/></label>
    <button type="button" className="button" disabled={busy} onClick={() => translate()}>{busy?<LoaderCircle size={17} className="spin"/>:<Languages size={17}/>}Translate</button>
    {error&&<p role="alert" className="error">{error}</p>}
    {output&&<div className="language-output"><span className="eyebrow">TRANSLATION</span><p>{output}</p><button type="button" className="outline-button" onClick={() => { void navigator.clipboard?.writeText(output); }}><Copy size={15}/>Copy</button><button type="button" className="outline-button" onClick={() => speak(output,to)}><Volume2 size={15}/>Speak</button></div>}
    <section className="language-phrases"><h3>Quick Bangla phrases</h3><p>Tap a phrase to translate it into your selected language.</p>{phrases.map(([english,bangla])=><button type="button" key={english} onClick={() => { setFrom('bn'); setInput(bangla); void translate(bangla,'bn'); }}><span>{english}</span><strong lang="bn">{bangla}</strong></button>)}</section>
    <small className="language-privacy-note">Text you submit is sent to MyMemory’s translation service to provide a result.</small>
  </div>;
}
