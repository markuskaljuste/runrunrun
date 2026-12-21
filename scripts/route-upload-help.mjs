import {esc} from './core.mjs';

const screenshotSizes = {
 'garmin-activities': [1280,745],
 'garmin-export': [1280,1105],
 'mymaps-create': [1280,640],
 'mymaps-import': [1280,608],
 'mymaps-share': [1280,867]
};

function screenshot(url,key,alt,caption) {
 const [width,height]=screenshotSizes[key];
 const full=url('/assets/tutorials/route-sharing/'+key+'.webp');
 const small=url('/assets/tutorials/route-sharing/'+key+'-640.webp');
 return `<figure class="route-help-image"><a href="${full}" target="_blank" rel="noopener noreferrer" aria-label="${esc('Open larger image: '+alt)}"><img src="${full}" srcset="${small} 640w, ${full} 1280w" sizes="(max-width: 720px) 82vw, 680px" width="${width}" height="${height}" alt="${esc(alt)}" loading="lazy" decoding="async"></a><figcaption>${caption}</figcaption></figure>`;
}

export function renderRouteUploadHelp(url) {
 return `<div class="route-upload-help">
 <p class="route-help-intro">Need help with your route? Follow the guides below on a computer. Select any screenshot to see it larger.</p>
 <details class="contact-notice route-upload-guide">
 <summary><h2>How to download a GPX from Garmin Connect</h2></summary>
 <div class="route-guide-body">
 <ol class="route-guide-steps">
 <li><h3>Open your activity</h3><p>Sign in to <a href="https://connect.garmin.com/" target="_blank" rel="noopener noreferrer">Garmin Connect in your web browser</a>. In the left menu, choose <b>Activities</b> → <b>All Activities</b>, then open the run you want to share.</p>
 ${screenshot(url,'garmin-activities','Garmin Connect Activities menu with All Activities and a list of recorded runs','Open the run from Activities → All Activities.')}</li>
 <li><h3>Choose Export to GPX</h3><p>On the activity page, click the <b>settings gear in the top-right corner</b>. In the menu, choose <b>Export to GPX</b>.</p>
 ${screenshot(url,'garmin-export','Garmin Connect activity settings menu with Export to GPX highlighted','Choose Export to GPX from the settings menu.')}</li>
 <li><h3>Find the downloaded file</h3><p>Your browser downloads a file ending in <b>.gpx</b>, usually to your <b>Downloads</b> folder. Back in this form, choose <b>Upload a GPX file</b> and attach it below.</p><p class="route-help-tip">Use <b>Export to GPX</b>, rather than Export File, which may download a FIT file.</p></li>
 </ol>
 <p class="route-help-source"><a href="https://support.garmin.com/en-US/?faq=W1TvTPW8JZ6LfJSfK512Q8" target="_blank" rel="noopener noreferrer">Garmin’s official export guide</a></p>
 </div></details>
 <details class="contact-notice route-upload-guide">
 <summary><h2>How to import a GPX into Google My Maps</h2></summary>
 <div class="route-guide-body">
 <p>You can upload the GPX directly to this form, or create your own map and share its link.</p>
 <ol class="route-guide-steps">
 <li><h3>Create a new map</h3><p>On a computer, open <a href="https://mymaps.google.com/" target="_blank" rel="noopener noreferrer">Google My Maps</a> and sign in to your Google account. Click <b>Create a new map</b>. This is My Maps, rather than the ordinary Google Maps app.</p>
 ${screenshot(url,'mymaps-create','Google My Maps home page with the Create a new map button','Start with Create a new map in Google My Maps.')}</li>
 <li><h3>Name the map and import your GPX</h3><p>Click <b>Untitled map</b> to give it a name, such as your destination and route. Under the first layer, click <b>Import</b>, choose <b>Upload</b> → <b>Browse</b>, and select the downloaded <b>.gpx</b> file. You can also drag it into the upload area.</p>
 ${screenshot(url,'mymaps-import','My Maps Import link and file picker showing Upload and Browse','Use Import → Upload → Browse to choose your GPX file.')}</li>
 <li><h3>Check the route and allow link sharing</h3><p>Wait for the route to appear, then check it on the map. Click <b>Share</b> and turn on <b>Anyone with this link can view</b>.</p><p>The second switch, <b>Let others search for and find this map on the internet</b>, is optional. You do not need to make the map searchable to submit it.</p>
 ${screenshot(url,'mymaps-share','My Maps Share map dialog with link-sharing switches, sharing URL and copy button','Link viewing is required. The separate internet-search switch is optional.')}</li>
 <li><h3>Copy the link into this form</h3><p>Use the <b>copy icon beside the sharing link</b>. Back here, choose <b>Share a Google My Maps link</b> and paste it into the <b>Google My Maps sharing link</b> field below. You can check the link in a private browser window to confirm the map opens without signing in.</p></li>
 </ol>
 <p class="route-help-source">Google’s official guides: <a href="https://support.google.com/mymaps/answer/3024836?hl=en" target="_blank" rel="noopener noreferrer">import a file</a> · <a href="https://support.google.com/mymaps/answer/3109452?hl=en" target="_blank" rel="noopener noreferrer">share your map</a>.</p>
 </div></details>
 </div>`;
}
