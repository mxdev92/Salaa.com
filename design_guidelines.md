# Design Guidelines: Salaa.net WebView App

## Brand Identity

**Purpose**: A professional, distraction-free native wrapper for the Salaa.net web application.

**Aesthetic Direction**: Brutally minimal. This app exists to showcase the website content without interference. The UI should be invisible - users should feel they're using the website directly, not an app container.

**Memorable Element**: Seamlessness. The transition from splash to website should be instant and smooth, with no intermediate chrome or navigation elements visible.

## Navigation Architecture

**Root Navigation**: Single-screen app (no tabs, no drawer, no visible navigation)

**Screen List**:
1. **WebView Screen** - Displays https://salaa.net/ in fullscreen

## Screen-by-Screen Specifications

### WebView Screen
**Purpose**: Display Salaa.net website in native fullscreen container

**Layout**:
- No header (completely chromeless)
- WebView fills entire screen edge-to-edge
- No safe area padding (website handles its own spacing)
- No floating elements
- No visible loading indicators (use splash screen for initial load)

**States**:
- **Loading**: Show splash screen during initial page load, then hide once loaded
- **Error State**: If page fails to load, show centered error message:
  - Icon: Feather "wifi-off" icon
  - Text: "Unable to load Salaa.net"
  - Text: "Check your internet connection"
  - Retry button (only button in entire app)
  - Background: Colors.background
  - Button style: solid primary color, rounded corners

**WebView Configuration**:
- Enable JavaScript
- Enable zoom controls (pinch-to-zoom)
- Load https://salaa.net/ on launch
- Handle all navigation within WebView (no external browser)
- Back button (Android) navigates within WebView history when available

## Color Palette

**Professional Neutral**:
- `primary`: #2C3E50 (deep slate - for error screen retry button)
- `background`: #FFFFFF (white - for error screen background)
- `text`: #1A1A1A (near-black - for error messages)
- `textSecondary`: #6B7280 (gray - for error subtext)

## Typography

**System Default**: SF Pro (iOS) / Roboto (Android)
- Error screen uses system defaults for universal readability
- Headline (error title): System Bold, 18px
- Body (error message): System Regular, 15px

## Assets to Generate

### App Icon (icon.png)
**Description**: Clean, professional logo mark based on Salaa.net branding. Use website's primary brand color if identifiable, otherwise use deep slate (#2C3E50) on white background with subtle padding.
**Where Used**: Device home screen, app launcher

### Splash Icon (splash-icon.png)
**Description**: Same as app icon but optimized for splash screen display
**Where Used**: App launch screen (shown while WebView loads initial page)

### Error State Icon
**Description**: NOT NEEDED - use Feather "wifi-off" system icon
**Where Used**: Error screen when page fails to load

---

**Critical Implementation Notes**:
- NO navigation bars, tab bars, headers, or floating buttons
- WebView uses edge-to-edge display (ignores safe areas)
- Only UI chrome is the error state when network fails
- Splash screen disappears immediately after first page load completes
- The app should feel indistinguishable from using the website in Safari/Chrome