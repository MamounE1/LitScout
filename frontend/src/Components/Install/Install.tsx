import { useState } from 'react';
import { CircleCheck, EllipsisVertical, Share, SquarePlus, X } from 'lucide-react';
import { promptInstall, useInstallMode } from '../../lib/install';
import { PHONE_QUERY, useMediaQuery, useStoredState } from '../../hooks';
import { useToast } from '../../context/ToastContext';
import Modal from '../ui/Modal';
import './Install.css';

/** Starts installation: the native dialog where available, otherwise step-by-step help. */
function useInstallAction() {
  const mode = useInstallMode();
  const toast = useToast();
  const [helpOpen, setHelpOpen] = useState(false);

  async function install() {
    if (mode === 'prompt') {
      if (await promptInstall()) toast('LitScout was added to your device');
    } else {
      setHelpOpen(true);
    }
  }

  const help = <InstallHelp open={helpOpen} onClose={() => setHelpOpen(false)} ios={mode === 'ios'} />;
  return { mode, install, help };
}

function InstallHelp({ open, onClose, ios }: { open: boolean; onClose: () => void; ios: boolean }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add to Home Screen"
      size="sm"
      footer={<button className="btn btnPrimary" onClick={onClose}>Got it</button>}
    >
      <img className="installHelpIcon" src="/icons/icon-192.png" alt="" width={72} height={72} />
      {ios ? (
        <ol className="installSteps">
          <li>
            <span className="installStepIcon"><Share size={18} /></span>
            <span>Tap <strong>Share</strong> in Safari's toolbar.</span>
          </li>
          <li>
            <span className="installStepIcon"><SquarePlus size={18} /></span>
            <span>Scroll down and choose <strong>Add to Home Screen</strong>.</span>
          </li>
          <li>
            <span className="installStepIcon"><CircleCheck size={18} /></span>
            <span>Tap <strong>Add</strong>. LitScout opens full screen, like an app.</span>
          </li>
        </ol>
      ) : (
        <ol className="installSteps">
          <li>
            <span className="installStepIcon"><EllipsisVertical size={18} /></span>
            <span>Open your browser's <strong>menu</strong>.</span>
          </li>
          <li>
            <span className="installStepIcon"><SquarePlus size={18} /></span>
            <span>Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</span>
          </li>
          <li>
            <span className="installStepIcon"><CircleCheck size={18} /></span>
            <span>Confirm. LitScout gets its own icon and window.</span>
          </li>
        </ol>
      )}
      <p className="muted installNote">Your library stays on this device either way. No account or app store needed.</p>
    </Modal>
  );
}

/**
 * Home-page banner. Shown on phones (where an app icon matters most) or wherever the browser
 * offers one-tap install; hidden once installed or dismissed.
 */
export function InstallBanner() {
  const { mode, install, help } = useInstallAction();
  const isPhone = useMediaQuery(PHONE_QUERY);
  const [dismissed, setDismissed] = useStoredState<'yes' | 'no'>('litscout:install-dismissed', 'no');

  if (mode === 'installed' || dismissed === 'yes' || !(isPhone || mode === 'prompt')) return help;

  return (
    <>
      <div className="installBanner" role="region" aria-label="Install LitScout">
        <img src="/icons/icon-192.png" alt="" width={44} height={44} />
        <div className="installBannerText">
          <strong>Install LitScout</strong>
          <span>Add it to your home screen</span>
        </div>
        <button className="btn btnPrimary btnSm" onClick={install}>Install</button>
        <button className="iconBtn installDismiss" onClick={() => setDismissed('yes')} aria-label="Dismiss">
          <X size={18} />
        </button>
      </div>
      {help}
    </>
  );
}

/** Profile-page panel: always available, so a dismissed banner isn't the only way in. */
export function InstallPanel() {
  const { mode, install, help } = useInstallAction();
  return (
    <section className="panel installPanel">
      <div className="panelTitle">App</div>
      {mode === 'installed' ? (
        <p className="muted"><CircleCheck size={15} className="installOk" /> You're using the installed LitScout app.</p>
      ) : (
        <>
          <p className="muted">Install LitScout on this device for a home-screen icon and a full-screen app window.</p>
          <button className="btn btnSecondary btnSm" onClick={install}>
            <img src="/icons/favicon-32.png" alt="" width={16} height={16} /> Install app
          </button>
        </>
      )}
      {help}
    </section>
  );
}
