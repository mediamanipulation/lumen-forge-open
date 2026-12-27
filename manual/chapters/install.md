# Installing and opening

Lumen Forge runs as a Windows program or as a web page. This chapter covers installing the
Windows app, opening the web version on a computer, phone or tablet, updating, removing it, and
the one place where it can't save files.

## The Windows app {badge:windows}

The Windows app needs 64-bit Windows 10 or 11. It comes as two installers that put the same app
on your PC. You only need one of them; you get them from the person or site you got Lumen Forge
from. For version 0.3.0 they're named:

- `Lumen Forge_0.3.0_x64-setup.exe`: a **setup program**.
- `Lumen Forge_0.3.0_x64_en-US.msi`: a **Windows Installer package** (an MSI).

### Which installer to pick

Pick the setup program unless you're installing Lumen Forge for everyone who uses the PC, or
your IT department installs software for you with MSI packages.

| | Setup program (`.exe`) | Windows Installer (`.msi`) |
|---|---|---|
| Installs for | you only | everyone who uses the PC |
| Asks for administrator permission | no | yes |
| Puts the app in | your own app folder (`%LOCALAPPDATA%\Lumen Forge`), or a folder you choose | `C:\Program Files\Lumen Forge`, or a folder you choose |
| Shortcuts | a Start menu shortcut, and a desktop shortcut unless you untick "Create desktop shortcut" on its last page | a Start menu shortcut and a desktop shortcut |
| Uninstalling can delete your saved looks | only if you tick "Delete the application data" | no |

Both installers check that the PC has Microsoft Edge WebView2, the part of Windows that the app
draws its window with. Windows 11 always has it, and most Windows 10 PCs do too. If it's missing,
the installer downloads it, so the PC needs to be online while you install.

:::note
Stick to one kind of installer. If Lumen Forge was installed from the MSI and you run the setup
program, the setup program removes the MSI's copy first.
:::

### Install with the setup program

1. Double-click `Lumen Forge_0.3.0_x64-setup.exe`.
2. On some PCs, Windows may show "Windows protected your PC" before the setup program starts,
   most likely when the installer was downloaded from the internet. If it does, click **More
   info**, then **Run anyway**. The warning is about programs Windows doesn't know yet: the
   Lumen Forge installers aren't signed with a publisher certificate.
3. A window called "Lumen Forge Setup" opens on "Welcome to Lumen Forge Setup". Click **Next >**.

   ![The setup program's first page, "Welcome to Lumen Forge Setup"](shot:win-welcome)

4. "Choose Install Location" suggests a folder in your own account,
   `C:\Users\<your name>\AppData\Local\Lumen Forge`, and says how much space the app needs (under
   4 MB). That folder is fine; **Browse...** picks another. Click **Next >**: installing starts
   straight away.

   ![The "Choose Install Location" page, suggesting the Lumen Forge folder in your AppData folder](shot:win-folder)

5. The "Installing" page fills a bar as it copies the app. It takes a moment.

   ![The "Installing" page, copying lumen-forge.exe](shot:win-installing)

   When the page says "Installation Complete" and "Setup was completed successfully.", click
   **Next >**.

   ![The "Installation Complete" page, with the bar full and Next > available](shot:win-complete)

6. The last page, "Completing Lumen Forge Setup", has two boxes, both ticked at first: **Run Lumen
   Forge** starts it when you click **Finish**, and **Create desktop shortcut** puts a shortcut on
   your desktop. Untick either one if you don't want it, then click **Finish**.

   ![The last page, "Completing Lumen Forge Setup", with "Run Lumen Forge" and "Create desktop shortcut" both ticked](shot:win-finished)

The setup program doesn't ask for administrator permission, and it puts "Lumen Forge" straight
into the Start menu's list of apps, not in a folder of its own.

### Install with the MSI

This manual doesn't show the MSI's pages. They're the usual pages of a Windows Installer
package, and these are the usual steps:

1. Double-click `Lumen Forge_0.3.0_x64_en-US.msi`.
2. Windows may show "Windows protected your PC" here too. If it does, click **More info**, then
   **Run anyway**.
3. Go through the installer's pages. The folder it suggests is fine.
4. When Windows asks whether to let the installer make changes, click **Yes**. This needs an
   administrator's password on an account that isn't an administrator.
5. On the last page, click **Finish**. If it offers to start Lumen Forge, leave that ticked to
   start it now.

### Opening Lumen Forge

Start Lumen Forge from the Start menu (type "Lumen" in the Start menu's search) or from its
desktop shortcut.

It opens in a window titled "Lumen Forge", 1,440 by 900 pixels, which you can make smaller, down
to 1,000 by 640. The first time, it shows Gradient Lab's starting look with a ring of twelve
mutations around it, and nothing moves until you press Play. After that it opens where you left
off: the forge you were in, every forge's look, your locks, the Gentle–Wild slider and the
Format. It doesn't keep your undo history or your lineage between visits (see
[What Lumen Forge remembers between visits](settings.md#what-lumen-forge-remembers-between-visits)).

![The Windows app's window, titled "Lumen Forge", reopened where it was left: Texture Forge, in the 16:9 Format, with its ring of twelve mutations](shot:win-app)

The badge next to the name says **Windows app**. [A tour of the screen](tour.md) names every
part of the window. If you make the window narrower than about 1,400 pixels, the forge tabs at
the top no longer all fit: they scroll sideways, as [The top bar](tour.md#the-top-bar)
explains.

### Where the Windows app keeps your work

Your saved looks, the images you've brought in, your settings and where you left off are kept in
Lumen Forge's application data on this PC, in your user account
(`%LOCALAPPDATA%\com.mediamanipulation.lumenforge`). They don't move to another PC by themselves,
and a browser's copy of Lumen Forge has a Library of its own. To take your looks elsewhere, use
the Library's **Export…** and **Import…** (see [Library files](library.md#library-files)).
[Where your work is kept](storage.md#in-the-windows-app) says more.

## In a web browser {badge:browser}

Open **https://mediamanipulation.com/lumen/** in a browser. There's nothing to install. Any
current browser with [[WebGL 2]] works; see [What your computer needs](welcome.md#what-your-computer-needs).
Bookmark the page to come back to it.

The web version is the same app as the Windows one, with these differences:

- Exports arrive as downloads, in your browser's usual downloads folder. Lumen Forge says
  "Saved" when it hands the file to the browser, even if you then cancel the download, because
  it can't tell. See [Where the file goes](export-images.md#where-the-file-goes).
- The Library's **Import…** uses the browser's file picker.
- Your saved looks, imported images, settings and where you left off are kept in this browser, for
  this website. Another browser, or the same browser on another computer, starts empty.

:::careful
Clearing your browser's history with "cookies and site data" (or "cookies and other site data")
ticked deletes your saved looks along with everything else Lumen Forge kept in that browser. Use
the Library's **Export…** first if you want to keep them. See
[Clearing the data](storage.md#clearing-the-data).
:::

In a private or incognito window, whatever Lumen Forge keeps is thrown away when you close the
window. Where a browser won't let it keep looks at all, the Library says "Saved looks can't be
kept in this browser. Export… keeps a copy.", and your saved looks last only until you close the
page.

## On a phone or tablet {badge:phone} {badge:tablet}

1. Open the phone's or tablet's web browser.
2. Go to **https://mediamanipulation.com/lumen/**.

On a phone, Lumen Forge shows the phone layout by itself. On a tablet it shows the desktop
layout, with a **Phone layout** button at the top left if you'd rather have the phone's. See
[How Lumen Forge picks its layout](tour.md#how-lumen-forge-picks-its-layout).

There's no app to install from an app store, and Lumen Forge doesn't install itself as a
home-screen app either: you open it in the browser each time. A bookmark makes that quick.

Inside Lumen Forge's phone layout, the browser's own pull-down-to-reload and two-finger zoom are
turned off, so that pulling and pinching act on the pictures. Turn the phone sideways and the
layout turns with it. [Lumen Forge on a phone](phone.md) covers the phone layout in full.

## Updating

**On the web**, there's nothing to do: a new version appears at the same address, and you get it
the next time you open or reload the page. Your saved looks are kept in the browser, not in the
page, so they're still there.

**In the Windows app**, Lumen Forge doesn't check for new versions or update itself. To update,
run the new version's installer, of the same kind you used before:

- **The setup program** sees the old version and, after its Welcome page, shows a page headed
  "Already Installed", with two choices: "Uninstall before installing" (chosen at first) and "Do
  not uninstall". Either is fine. If you keep "Uninstall before installing", the old version's
  uninstaller opens first.
- **The MSI** replaces the old version by itself.

:::careful
If the old version's uninstaller opens while you update, leave **Delete the application data**
unticked. Ticking it deletes your saved looks and imported images.
:::

If you run the setup program for the version that's already installed, its "Already Installed"
page offers **Add/Reinstall components** (chosen at first), which installs the same version again
over itself, and **Uninstall Lumen Forge**, which runs the uninstaller first and then installs it
again. Keep the first choice: your saved looks, images and settings stay as they were.

![The "Already Installed" page that appears when you run the setup program for the version that's already installed](shot:win-reinstall)

The app doesn't show its version number anywhere. To see which version is installed, open
Windows **Settings › Apps › Installed apps** and find Lumen Forge in the list.

## Uninstalling

**In the Windows app:**

1. Open **Settings › Apps › Installed apps** (on Windows 10, **Settings › Apps › Apps &
   features**).
2. Find **Lumen Forge**, click **⋯** next to it (on Windows 10, click its name), and click
   **Uninstall**.
3. Confirm.

If you installed it with the setup program, its uninstaller opens. It has a checkbox, "Delete
the application data". Leave it unticked to keep your saved looks, imported images and settings
on the PC, so that they come back if you install Lumen Forge again. Tick it to remove them too.

If you installed it with the MSI, Windows removes the app and leaves your saved looks, images and
settings on the PC.

:::careful
"Delete the application data" can't be undone. Use the Library's **Export…** first if you might
want your looks again.
:::

**On the web**, there's nothing to uninstall. To remove what Lumen Forge kept in a browser, clear
that browser's site data for mediamanipulation.com in the browser's settings. That deletes your
saved looks in that browser; see [Clearing the data](storage.md#clearing-the-data).

## If Export says it can't save files

Lumen Forge can be shown inside another web page: a preview pane in another website or app, for
example. Such previews are often sandboxed, which means they don't let the page inside them hand
you files. So whenever Lumen Forge finds itself inside another page, it assumes it can't save
files, and says so instead of failing:

- The **Export** popover's Image tab shows "This preview runs in a sandbox that can't save files.
  Export works in the Windows app or a regular browser tab." in place of its **Render PNG**
  button, and its Video tab shows the same in place of **Render video** (for a look that moves).
- The Library's **Export…** button is grayed out.
- The device badge's tooltip ends with " · file saving unavailable".

Everything else works. To export, open **https://mediamanipulation.com/lumen/** in a browser tab
of its own, or use the Windows app.

## Related

- [Welcome to Lumen Forge](welcome.md)
- [A tour of the screen](tour.md)
- [Your first look in ten minutes](first-look.md)
- [Where your work is kept](storage.md)
- [Troubleshooting](troubleshooting.md)
