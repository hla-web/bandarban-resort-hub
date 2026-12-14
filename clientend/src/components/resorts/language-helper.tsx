"use client";
import { useMemo, useState } from 'react';
import { ArrowLeftRight, Copy, ExternalLink, Languages, LoaderCircle, Volume2 } from 'lucide-react';
import communityCorpus from '../../../../shared/local-language-phrases.json';
import contributedMarmaPhrases from '../../../../shared/marma-community-phrases.json';

type CommunityPhrase = { English?: string; 'standard bangla'?: string; marma?: string; chakma?: string };
const corpus = [...communityCorpus, ...contributedMarmaPhrases] as CommunityPhrase[];
const internationalLanguages = [
  { code: 'en', name: 'English' }, { code: 'bn', name: 'Bangla' }, { code: 'my', name: 'Burmese' },
  { code: 'hi', name: 'Hindi' }, { code: 'ar', name: 'Arabic' }, { code: 'zh-CN', name: 'Chinese' },
  { code: 'es', name: 'Spanish' }, { code: 'fr', name: 'French' }, { code: 'de', name: 'German' },
  { code: 'ja', name: 'Japanese' }, { code: 'ko', name: 'Korean' }, { code: 'it', name: 'Italian' },
];
const communityLanguages = [
  { code: 'local:marma', name: 'Marma' }, { code: 'local:chakma', name: 'Chakma' },
  { code: 'local:mro', name: 'Mro' }, { code: 'local:tripura', name: 'Tripura / Kokborok' },
];
const quickPhrases = [
  'What is your name?', 'How are you?', 'Where do you live?', 'I am going to my uncle\'s house.',
  'Have you eaten rice?', 'Where is your house?', 'Come visit our house.', 'When will you return home?',
];
const normalize = (value: string) => value.trim().toLocaleLowerCase().replace(/[?!.,;:'"’]/g, '').replace(/\s+/g, ' ');
const localColumn = (code: string) => code === 'local:marma' ? 'marma' : code === 'local:chakma' ? 'chakma' : null;
const languageName = (code: string) => [...internationalLanguages, ...communityLanguages].find(item => item.code === code)?.name || code;
const phraseFor = (code: string, text: string) => {
  const column = localColumn(code);
  const value = (row: CommunityPhrase) => column ? row[column] : code === 'bn' ? row['standard bangla'] : row.English;
  return corpus.find(row => normalize(value(row) || '') === normalize(text));
};

async function translateInternational(text: string, source: string, target: string) {
  const params = new URLSearchParams({ q: text, langpair: `${source}|${target}` });
  const response = await fetch(`https://api.mymemory.translated.net/get?${params}`);
  if (!response.ok) throw new Error('The translation service is unavailable. Please try again.');
  const result = await response.json();
  const translated = result.responseData?.translatedText;
  if (result.responseStatus !== 200 || !translated) throw new Error('No translation was found for this language pair.');
  return translated as string;
}

export default function LanguageHelper() {
  const [from, setFrom] = useState('en');
  const [to, setTo] = useState('bn');
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [matches, setMatches] = useState<CommunityPhrase[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isCommunityMode = from.startsWith('local:') || to.startsWith('local:');

  const phraseRows = useMemo(() => {
    const query = normalize(input);
    if (!isCommunityMode) return [];
    const sourceColumn = localColumn(from);
    const sourceValue = (row: CommunityPhrase) => sourceColumn ? row[sourceColumn] : from === 'bn' ? row['standard bangla'] : row.English;
    return corpus.filter(row => {
      const source = normalize(sourceValue(row) || '');
      if (!source) return false;
      if (!query) return Boolean(row[localColumn(from) || 'English'] || row[localColumn(to) || 'English']);
      return source === query || source.includes(query) || query.includes(source);
    }).slice(0, 12);
  }, [from, input, isCommunityMode]);

  async function choosePhrase(row: CommunityPhrase) {
    const targetColumn = localColumn(to);
    const translated = targetColumn ? row[targetColumn] : to === 'bn' ? row['standard bangla'] : to === 'en' ? row.English : '';
    if (translated) { setOutput(translated); setError(''); return; }
    if (!to.startsWith('local:') && row.English) {
      setBusy(true); setError('');
      try { setOutput(await translateInternational(row.English, 'en', to)); }
      catch (cause) { setError(cause instanceof Error ? cause.message : 'Translation failed. Please try again.'); }
      finally { setBusy(false); }
      return;
    }
    setError(`This phrase is not available in ${languageName(to)} in the community corpus.`);
  }

  async function translate(text = input, source = from) {
    if (!text.trim()) { setError('Enter a word or sentence to translate.'); return; }
    setError(''); setOutput('');
    if (source.startsWith('local:') || to.startsWith('local:')) {
      if (source === 'local:mro' || to === 'local:mro') {
        setError('Mro phrase matches are not in the current corpus. Open the Mro community archive below to hear local recordings.'); return;
      }
      if (source === 'local:tripura' || to === 'local:tripura') {
        setError('Use the community Kokborok translator below for Tripura / Kokborok text.'); return;
      }
      if (to === 'local:marma' && !source.startsWith('local:') && source !== 'en' && source !== 'bn') {
        setBusy(true);
        try {
          const english = await translateInternational(text.trim(), source, 'en');
          const matchedPhrase = phraseFor('en', english);
          if (matchedPhrase) await choosePhrase(matchedPhrase);
          else setError('The English translation did not match a Marma phrase in this community collection.');
        } catch (cause) { setError(cause instanceof Error ? cause.message : 'Translation failed. Please try again.'); }
        finally { setBusy(false); }
        return;
      }
      const row = phraseFor(source, text);
      if (row) { await choosePhrase(row); return; }
      setError('No exact community phrase match. Review the suggested phrases below, or try shorter wording.'); return;
    }
    setBusy(true);
    try {
      setOutput(await translateInternational(text.trim(), source, to));
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Translation failed. Please try again.'); }
    finally { setBusy(false); }
  }

  function speak(text: string, code: string) {
    if (!('speechSynthesis' in window)) { setError('Spoken playback is not available in this browser.'); return; }
    const utterance = new SpeechSynthesisUtterance(text); utterance.lang = code === 'zh-CN' ? 'zh-CN' : code; window.speechSynthesis.speak(utterance);
  }

  return <div className="language-helper">
    <p>Translate everyday messages for guests, guides, and resort staff. For community languages, this helper uses reviewed phrase matches where available instead of guessing a translation.</p>
    <div className="language-pair">
      <label>From<select value={from} onChange={event => { setFrom(event.target.value); setOutput(''); setError(''); }}><optgroup label="International languages">{internationalLanguages.map(language => <option key={language.code} value={language.code}>{language.name}</option>)}</optgroup><optgroup label="Bandarban community languages">{communityLanguages.map(language => <option key={language.code} value={language.code}>{language.name}</option>)}</optgroup></select></label>
      <button type="button" className="icon-button" aria-label="Swap languages" onClick={() => { setFrom(to); setTo(from); setInput(output || input); setOutput(''); setMatches([]); setError(''); }}><ArrowLeftRight size={18}/></button>
      <label>To<select value={to} onChange={event => { setTo(event.target.value); setOutput(''); setError(''); }}><optgroup label="International languages">{internationalLanguages.map(language => <option key={language.code} value={language.code}>{language.name}</option>)}</optgroup><optgroup label="Bandarban community languages">{communityLanguages.map(language => <option key={language.code} value={language.code}>{language.name}</option>)}</optgroup></select></label>
    </div>
    <label className="language-input-label">Message<textarea value={input} maxLength={500} rows={4} placeholder="Type a message…" onChange={event => { setInput(event.target.value); setOutput(''); setError(''); }}/></label>
    <button type="button" className="button" disabled={busy} onClick={() => translate()}>{busy ? <LoaderCircle size={17} className="spin"/> : <Languages size={17}/>}Translate</button>
    {error && <p role="status" className="language-helper-message">{error}</p>}
    {output && <div className="language-output"><span className="eyebrow">{languageName(to)} {isCommunityMode && (to.startsWith('local:') || to === 'bn' || to === 'en') ? 'phrase match' : 'translation'}</span><p>{output}</p><button type="button" className="outline-button" onClick={() => { void navigator.clipboard?.writeText(output); }}><Copy size={15}/>Copy</button>{!to.startsWith('local:')&&<button type="button" className="outline-button" onClick={() => speak(output, to)}><Volume2 size={15}/>Speak</button>}</div>}
    {isCommunityMode && <section className="language-phrases"><h3>Phrase suggestions</h3><p>Tap a result to use its equivalent. MELD phrases are CC BY 4.0; the romanized Marma phrases were contributed for this project.</p>{phraseRows.length ? phraseRows.map((row,index) => <button type="button" key={`${row.English}-${index}`} onClick={() => { void choosePhrase(row); }}><span>{from.startsWith('local:') ? row[localColumn(from) || 'chakma'] : from === 'bn' ? row['standard bangla'] : row.English}</span><strong>{to.startsWith('local:') ? row[localColumn(to) || 'chakma'] || 'No phrase in this dataset' : to === 'bn' ? row['standard bangla'] : to === 'en' ? row.English : `Translate to ${languageName(to)}`}</strong></button>) : <p>Type a short phrase to search the community phrase dataset.</p>}</section>}
    <section className="language-community-resources"><h3>Community language resources</h3><p>Tripura / Kokborok has an online text translator. Mro recordings can help you share and listen to local speech.</p><a href="https://www.adivaani.tribal.gov.in/languages/kok" target="_blank" rel="noreferrer">Open Tripura / Kokborok text translator <ExternalLink size={14}/></a><a href="https://lob.bangla.gov.bd/languages/mro" target="_blank" rel="noreferrer">Open Mro community audio archive <ExternalLink size={14}/></a><a href="https://lob.bangla.gov.bd/languages/marma" target="_blank" rel="noreferrer">Open Marma audio archive <ExternalLink size={14}/></a><a href="https://data.mendeley.com/datasets/dy5dyfygbp/4" target="_blank" rel="noreferrer">Phrase source and attribution: MELD, CC BY 4.0 <ExternalLink size={14}/></a></section>
    <small className="language-privacy-note">International text translations are sent to MyMemory. For a community phrase translated to an international language, the matched English equivalent is sent to MyMemory. Community phrase matching runs in this app. Matches are short phrases, not full-sentence machine translation.</small>
  </div>;
}
