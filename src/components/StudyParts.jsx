// 学习页的公共零件。各外观自由组合
import Icon, { IconButton } from './Icon.jsx';
import { FavoriteButton } from './Word.jsx';
import { useUI } from './ui.js';

export function StudyTools({ study }) {
  const { openThemes } = useUI();
  return (
    <div className="flex toolset">
      <IconButton icon="undo" label="撤销上一次（Z）" disabled={!study.canUndo} onClick={study.undo} />
      <FavoriteButton id={study.card.id} />
      <IconButton icon="palette" label="更换外观" onClick={openThemes} />
    </div>
  );
}
export function Choices({ study }) {
  const { options, picked, pick } = study, done = picked !== null;
  return (
    <div className="choices" role="group" aria-label="四选一">
      <p>{!done ? '选出意思最接近的一项' : options[picked].right ? '选对了，再看一遍释义' : '看一下正确的释义'}<small>本次已记为不认识</small></p>
      {options.map((o, i) => {
        const state = !done ? '' : o.right ? 'right' : i === picked ? 'wrong' : 'rest';
        return (
          <button type="button" key={i} disabled={done} className={`option ${state}`} onClick={() => pick(i)}>
            <span className="which">{i + 1}</span><span>{o.text}</span>
            {state === 'right' && <><Icon name="check" size={17} /><span className="sr">正确</span></>}
            {state === 'wrong' && <><Icon name="close" size={17} /><span className="sr">你选的</span></>}
          </button>
        );
      })}
    </div>
  );
}
/** 核对和详解时的附加操作 */
export function DetailExtras({ study }) {
  return (
    <div className="extras">
      {study.difficult && <p className="tip"><Icon name="bulb" size={17} /><span>这个词最近总忘。换个学法：写一句和自己有关的例句，比多刷几遍管用。</span></p>}
      <button type="button" className="minor" onClick={study.edit}><Icon name="edit" size={15} />{study.card.example ? '修改释义或例句' : '修改释义，或加一句例句'}</button>
    </div>
  );
}
export const keyName = (k) => (k === ' ' ? '空格' : k);
