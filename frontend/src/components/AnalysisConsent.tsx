import { useEffect, useState } from 'react';
import { useLocale } from '../context/LocaleContext.js';
import { api } from '../services/api.js';

export function AnalysisConsent() {
  return <><ConsentControl purpose="analysis" /><ConsentControl purpose="scoring" /></>;
}

function ConsentControl({ purpose }: { purpose: 'analysis' | 'scoring' }) {
  const { t } = useLocale();
  const scoring = purpose === 'scoring';
  const load = scoring ? api.getScoringConsent : api.getAnalysisConsent;
  const save = scoring ? api.setScoringConsent : api.setAnalysisConsent;
  const [current, setCurrent] = useState<{ policy: string; granted: boolean }>();
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    load().then((result) => {
      if (active) setCurrent(result);
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => { active = false; };
  }, [load]);

  async function changeConsent() {
    if (!current) return;
    setSaving(true);
    setFailed(false);
    try {
      setCurrent(await save(current.policy, !current.granted));
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="civic-consent">
      <div>
        <h3>{scoring ? t('AI-assisted scoring', 'AI-सहाय्यित गुणांकन') : t('Optional project analysis', 'ऐच्छिक प्रकल्प विश्लेषण')}</h3>
        <p>{scoring ? t(
          'Allow NexusGate to process your project description, extracted pitch text and available evidence using a local Ollama model for suggested scores and review guidance. The organizer approves the results. You can withdraw permission before publication or use manual judging.',
          'सुचवलेले गुण मिळवण्यासाठी NexusGate ला तुमच्या प्रकल्पाचे वर्णन, सादरीकरणातील मजकूर आणि उपलब्ध पुरावे स्थानिक Ollama मॉडेल वापरून तपासण्याची परवानगी द्या. आयोजक निकाल मंजूर करतात. निकाल जाहीर होण्यापूर्वी तुम्ही परवानगी मागे घेऊ शकता किंवा मानवी परीक्षण निवडू शकता.',
        ) : t(
          'Allow NexusGate to read your submitted public GitHub commit and uploaded pitch deck to find evidence for reviewers. Human review is available either way. You can withdraw permission at any time.',
          'परीक्षकांसाठी पुरावे शोधण्यासाठी NexusGate ला तुमचा सार्वजनिक GitHub कमिट आणि अपलोड केलेले सादरीकरण वाचण्याची परवानगी द्या. दोन्ही पर्यायांत मानवी परीक्षण उपलब्ध आहे. परवानगी कधीही मागे घेता येते.',
        )}</p>
        {saving && <p role="status">{t('Saving permission…', 'परवानगी जतन करत आहोत…')}</p>}
        {current && !saving && <p role="status">{current.granted ? t('Permission granted', 'परवानगी दिली आहे') : t('Manual review selected', 'मानवी परीक्षण निवडले आहे')}</p>}
        {failed && <p role="status">{t('Permission settings could not be updated. Check your connection.', 'परवानगीची माहिती अद्ययावत करता आली नाही. कनेक्शन तपासा.')}</p>}
      </div>
      {current && <button type="button" className="civic-button" disabled={saving} onClick={changeConsent}>
        {current.granted ? t('Withdraw permission', 'परवानगी मागे घ्या') : scoring ?
          t('Allow AI scoring', 'AI गुणांकनास परवानगी द्या') : t('Allow analysis', 'विश्लेषणास परवानगी द्या')}
      </button>}
    </div>
  );
}
