"use client";
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, Copy, ExternalLink, Languages, LoaderCircle, Mic, Square, Volume2 } from 'lucide-react';
import { api, post } from '@/lib/api';
import communityCorpus from '../../../../shared/local-language-phrases.json';
import contributedMarmaPhrases from '../../../../shared/marma-community-phrases.json';
import contributedChakmaPhrases from '../../../../shared/chakma-community-phrases.json';

type CommunityPhrase = { English?: string; 'standard bangla'?: string; marma?: string; chakma?: string };
const corpus = [...communityCorpus, ...contributedMarmaPhrases, ...contributedChakmaPhrases] as CommunityPhrase[];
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
const normalize = (value: string) => value.trim().toLocaleLowerCase().replace(/[?!.,;:'"’]/g, '').replace(/\s+/g, ' ');
const localColumn = (code: string) => code === 'local:marma' ? 'marma' : code === 'local:chakma' ? 'chakma' : null;
const languageName = (code: string) => [...internationalLanguages, ...communityLanguages].find(item => item.code === code)?.name || code;

type TranslationResult = { translation: string; note: string; confidence: 'high'|'medium'|'low' };
const translateWithGemini = (text: string, source: string, target: string) => post<TranslationResult>('/translate', {text,source,target});
type VoiceTranslationResult = TranslationResult & { transcription: string };

export default function LanguageHelper() {
  const [from, setFrom] = useState('en');
  const [to, setTo] = useState('bn');
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [translationNote, setTranslationNote] = useState('');
  const [outputKind, setOutputKind] = useState<'ai'|'voice'|'phrase'>('ai');
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder|null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<ReturnType<typeof setTimeout>|null>(null);
  const isCommunityMode = from.startsWith('local:') || to.startsWith('local:');

  useEffect(() => () => {
    if(recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
    const recorder=recorderRef.current;
    if(recorder&&recorder.state!=='inactive') {
      recorder.onstop=null;
      recorder.ondataavailable=null;
      recorder.stream.getTracks().forEach(track=>track.stop());
      recorder.stop();
    }
  },[]);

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
    if (translated) { setOutput(translated); setOutputKind('phrase'); setTranslationNote(''); setError(''); return; }
    if (!to.startsWith('local:') && row.English) {
      setBusy(true); setError('');
      try {
        const result=await translateWithGemini(row.English,'en',to);
        if(!result.translation) { setOutput(''); setError(result.note||'Gemini could not translate this phrase.'); return; }
        setOutput(result.translation); setOutputKind('ai'); setTranslationNote(result.note||(result.confidence==='low'?'Please ask a fluent speaker to review this translation.':''));
      }
      catch (cause) { setError(cause instanceof Error ? cause.message : 'Translation failed. Please try again.'); }
      finally { setBusy(false); }
      return;
    }
    setError(`This phrase is not available in ${languageName(to)} in the community corpus.`);
  }

  async function translate(text = input, source = from) {
    if (!text.trim()) { setError('Enter a word or sentence to translate.'); return; }
    setError(''); setOutput(''); setTranslationNote(''); setBusy(true);
    try {
      const result=await translateWithGemini(text.trim(),source,to);
      if(!result.translation) { setError(result.note||'Gemini could not translate this phrase.'); return; }
      setOutput(result.translation); setOutputKind('ai'); setTranslationNote(result.note||(result.confidence==='low'?'Please ask a fluent speaker to review this translation.':''));
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Translation failed. Please try again.'); }
    finally { setBusy(false); }
  }

  async function translateRecording(audio: Blob) {
    if(audio.size>5*1024*1024) { setError('That recording is too large. Keep voice messages under 15 seconds.'); return; }
    setBusy(true); setError(''); setOutput(''); setTranslationNote('');
    try {
      const query=new URLSearchParams({source:from,target:to});
      const result=await api<VoiceTranslationResult>(`/translate-audio?${query}`,{method:'POST',headers:{'Content-Type':audio.type||'audio/webm'},body:audio});
      if(result.transcription) setInput(result.transcription);
      if(!result.translation) { setError(result.note||'Gemini could not translate this recording.'); return; }
      setOutput(result.translation); setOutputKind('voice'); setTranslationNote(result.note||(result.confidence==='low'?'Please ask a fluent speaker to review this translation.':''));
    } catch(cause) { setError(cause instanceof Error?cause.message:'Voice translation failed. Please try again.'); }
    finally { setBusy(false); }
  }

  async function startRecording() {
    setError(''); setOutput(''); setTranslationNote('');
    if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined') { setError('Voice recording is not supported in this browser.'); return; }
    try {
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      const mimeType=MediaRecorder.isTypeSupported('audio/webm;codecs=opus')?'audio/webm;codecs=opus':MediaRecorder.isTypeSupported('audio/webm')?'audio/webm':undefined;
      const recorder=mimeType?new MediaRecorder(stream,{mimeType}):new MediaRecorder(stream);
      recorderRef.current=recorder; audioChunksRef.current=[];
      recorder.ondataavailable=event=>{if(event.data.size>0) audioChunksRef.current.push(event.data);};
      recorder.onerror=()=>{stream.getTracks().forEach(track=>track.stop());recorderRef.current=null;setRecording(false);setError('The microphone recording failed. Please try again.');};
      recorder.onstop=()=>{
        stream.getTracks().forEach(track=>track.stop());recorderRef.current=null;setRecording(false);
        if(recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
        const audio=new Blob(audioChunksRef.current,{type:recorder.mimeType||'audio/webm'});
        if(audio.size<100) { setError('No speech was recorded. Try again and speak after recording starts.'); return; }
        void translateRecording(audio);
      };
      recorder.start();setRecording(true);
      recordingTimerRef.current=setTimeout(()=>{if(recorder.state==='recording') recorder.stop();},15000);
    } catch(cause) {
      const message=cause instanceof DOMException&&cause.name==='NotAllowedError'?'Allow microphone access in your browser to record a voice message.':'Could not start the microphone. Check your audio device and try again.';
      setError(message);
    }
  }

  function stopRecording() {
    if(recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
    const recorder=recorderRef.current;
    if(recorder&&recorder.state==='recording') recorder.stop();
  }

  function speak(text: string, code: string) {
    if (!('speechSynthesis' in window)) { setError('Spoken playback is not available in this browser.'); return; }
    const utterance = new SpeechSynthesisUtterance(text); utterance.lang = code === 'zh-CN' ? 'zh-CN' : code; window.speechSynthesis.speak(utterance);
  }

  return <div className="language-helper">
    <p>Translate free-form messages with Gemini. Community phrase suggestions are also available for short reviewed phrases.</p>
    <div className="language-pair">
      <label>From<select value={from} onChange={event => { setFrom(event.target.value); setOutput(''); setTranslationNote(''); setError(''); }}><optgroup label="Bandarban community languages">{communityLanguages.map(language => <option key={language.code} value={language.code}>{language.name}</option>)}</optgroup><optgroup label="International languages">{internationalLanguages.map(language => <option key={language.code} value={language.code}>{language.name}</option>)}</optgroup></select></label>
      <button type="button" className="icon-button" aria-label="Swap languages" onClick={() => { setFrom(to); setTo(from); setInput(output || input); setOutput(''); setTranslationNote(''); setError(''); }}><ArrowLeftRight size={18}/></button>
      <label>To<select value={to} onChange={event => { setTo(event.target.value); setOutput(''); setTranslationNote(''); setError(''); }}><optgroup label="Bandarban community languages">{communityLanguages.map(language => <option key={language.code} value={language.code}>{language.name}</option>)}</optgroup><optgroup label="International languages">{internationalLanguages.map(language => <option key={language.code} value={language.code}>{language.name}</option>)}</optgroup></select></label>
    </div>
    <label className="language-input-label">Message<textarea value={input} maxLength={500} rows={4} placeholder="Type a message…" onChange={event => { setInput(event.target.value); setOutput(''); setTranslationNote(''); setError(''); }}/></label>
    <div className="language-actions"><button type="button" className="button" disabled={busy||recording} onClick={() => translate()}>{busy ? <LoaderCircle size={17} className="spin"/> : <Languages size={17}/>}Translate</button><button type="button" className={`outline-button language-record-button${recording?' is-recording':''}`} disabled={busy} onClick={recording?stopRecording:startRecording}>{recording?<Square size={16} fill="currentColor"/>:<Mic size={17}/>} {recording?'Stop recording':'Speak to translate'}</button></div>
    <small className="language-voice-hint">Record up to 15 seconds. Your audio is sent to Gemini for transcription and translation.</small>
    {output && <div className="language-output"><span className="eyebrow">{outputKind==='ai'?'Gemini translation':outputKind==='voice'?`${languageName(to)} voice translation`:`${languageName(to)} phrase match`}</span><p>{output}</p>{translationNote&&<p role="note" className="language-helper-message">{translationNote}</p>}<button type="button" className="outline-button" onClick={() => { void navigator.clipboard?.writeText(output); }}><Copy size={15}/>Copy</button>{!to.startsWith('local:')&&<button type="button" className="outline-button" onClick={() => speak(output, to)}><Volume2 size={15}/>Speak</button>}</div>}
    {error && <p role="status" className="language-helper-message">{error}</p>}
    {isCommunityMode && <section className="language-phrases"><h3>Phrase suggestions</h3><p>Tap a result to use its equivalent. MELD phrases are CC BY 4.0; the romanized Marma and Chakma phrases were contributed for this project.</p>{phraseRows.length ? phraseRows.map((row,index) => <button type="button" key={`${row.English}-${index}`} onClick={() => { void choosePhrase(row); }}><span>{from.startsWith('local:') ? row[localColumn(from) || 'chakma'] : from === 'bn' ? row['standard bangla'] : row.English}</span><strong>{to.startsWith('local:') ? row[localColumn(to) || 'chakma'] || 'No phrase in this dataset' : to === 'bn' ? row['standard bangla'] : to === 'en' ? row.English : `Translate to ${languageName(to)}`}</strong></button>) : <p>Type a short phrase to search the community phrase dataset.</p>}</section>}
    <section className="language-community-resources"><h3>Community language resources</h3><p>Tripura / Kokborok has an online text translator. Mro recordings can help you share and listen to local speech.</p><a href="https://www.adivaani.tribal.gov.in/languages/kok" target="_blank" rel="noreferrer">Open Tripura / Kokborok text translator <ExternalLink size={14}/></a><a href="https://lob.bangla.gov.bd/languages/mro" target="_blank" rel="noreferrer">Open Mro community audio archive <ExternalLink size={14}/></a><a href="https://lob.bangla.gov.bd/languages/marma" target="_blank" rel="noreferrer">Open Marma audio archive <ExternalLink size={14}/></a><a href="https://data.mendeley.com/datasets/dy5dyfygbp/4" target="_blank" rel="noreferrer">Phrase source and attribution: MELD, CC BY 4.0 <ExternalLink size={14}/></a></section>
    <small className="language-privacy-note">Text and recorded voice messages sent for translation are processed by Google Gemini. Community phrase suggestions are stored in this app. Marma and Chakma voice recognition may need review by a fluent speaker.</small>
  </div>;
}
