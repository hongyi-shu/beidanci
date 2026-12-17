import Icon from '../../components/Icon.jsx';
import { Choices, DetailExtras, keyName, StudyTools } from '../../components/StudyParts.jsx';
import { Definition, Example, WordHead } from '../../components/Word.jsx';

export default function ClassicStudy({ study }) {
  const { card, phase, hint, open, actions } = study;
  return (
    <div className={`studysheet ${phase}`}>
      <header className="studyBar flex">
        <button type="button" className="leave" onClick={study.exit} aria-label="退出，稍后可以接着学"><Icon name="close" size={22} /><span>退出</span></button>
        <div className="meter">
          <div className="flex"><span>{study.label}</span><span>{study.done} / {study.total}</span></div>
          <div className="track" role="progressbar" aria-label="本组进度" aria-valuemin={0} aria-valuemax={study.total} aria-valuenow={study.done}><i style={{ width: `${(100 * study.done) / study.total}%` }} /></div>
        </div>
        <StudyTools study={study} />
      </header>
      <div className="studyBody" key={`${study.turn}${open}`}>
        <div className={`studyMain ${hint ? 'hinted' : ''}`}>
          <WordHead card={card} />
          {phase === 'front' && hint && <Example card={card} hint />}
          {phase === 'choice' && <Choices study={study} />}
          {open && <><Definition card={card} /><DetailExtras study={study} /></>}
        </div>
      </div>
      <footer className="ansBar">
        {study.showHint && <button type="button" className="hint" onClick={study.showHint}><Icon name="bulb" size={16} />例句提示 <small>计为不认识</small></button>}
        {study.tooEasy && <button type="button" className="hint" onClick={study.tooEasy}>太简单，很久以后再见</button>}
        <div className="answerRow">
          {actions.map((a) => <button type="button" key={a.id} className={`ans btn ${a.main ? 'primary' : ''}`} onClick={a.on}>{a.icon && <Icon name={a.icon} />}{a.label}<kbd>{keyName(a.key)}</kbd></button>)}
        </div>
        <p className="shortcuts"><span>R 朗读</span><span>Z 撤销</span><span>数字键作答</span></p>
      </footer>
    </div>
  );
}
