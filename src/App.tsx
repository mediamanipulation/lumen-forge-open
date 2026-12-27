import { DesktopLayout } from "./components/DesktopLayout";
import { PhoneLayout } from "./components/phone/PhoneLayout";
import { DEVICE } from "./device";
import { rendererError } from "./engine/scheduler";
import { offersPhoneLayout, useSettings, wantsPhoneLayout } from "./settings";
import { useLumen } from "./useLumen";

export default function App() {
  const [settings, setSettings] = useSettings();
  // The phone layout has no Studio Forge (docs/studio.md).
  const phone = wantsPhoneLayout(settings, DEVICE.kind);
  const lumen = useLumen(phone);

  if (!lumen.ready) {
    return (
      <div className="fatal">
        <h1>Lumen Forge needs WebGL 2</h1>
        <p>{rendererError()}</p>
        <p>Update your graphics driver, or check that hardware acceleration is enabled.</p>
      </div>
    );
  }

  if (phone) return <PhoneLayout lumen={lumen} settings={settings} setSettings={setSettings} />;
  // Tablets get the desktop layout but can switch to the phone one, and so can a phone set to
  // Desktop, to get back. Not touchscreen laptops, which report touch points too.
  return <DesktopLayout lumen={lumen} settings={settings} setSettings={setSettings} onPhoneLayout={offersPhoneLayout(DEVICE.kind) ? () => setSettings({ layout: "phone" }) : undefined} />;
}
