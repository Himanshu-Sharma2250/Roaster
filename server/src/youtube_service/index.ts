import {google} from "googleapis";
import http from "node:http";

const OAuth2 = google.auth.OAuth2;

const SCOPES = ["https://www.googleapis.com/auth/youtube.readonly"];
const MAX_ITEMS = 1000; 

const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI,
);

oauth2Client.on("tokens", function (tokens) {
    if (tokens.refresh_token) {
        console.log("New Refresh Token received");
        console.log("Refresh Token: ", tokens.refresh_token);
    }
});

// function createOAuthClient() {
//     return 
// }

// Authenticate 
async function authorize() {
    const GOOGLE_REFRESH_TOKEN = process.env.GOOGLE_REFRESH_TOKEN;
    if (GOOGLE_REFRESH_TOKEN) {
        oauth2Client.setCredentials({ refresh_token: GOOGLE_REFRESH_TOKEN });
        await oauth2Client.getAccessToken();
        return oauth2Client;
    }

    const authURL = oauth2Client.generateAuthUrl({
        access_type: "offline",
        prompt: "consent",
        scope: SCOPES
    });

    const redirectURL = new URL(process.env.GOOGLE_REDIRECT_URI as string);
    const port = Number(redirectURL.port || 8000);
    const callbackPath = redirectURL.pathname || "oauth2callback";
    console.log("Port in Authorize function is ", port);

    const code = await new Promise(function(resolve, reject) {
        const server = http.createServer(function(req, res) {
            console.log("Port in Authorize function is ", port);
            const reqURL = new URL(req.url as string, `http://localhost:${port}`);
            if (reqURL.pathname !== callbackPath) {
                res.writeHead(404);
                res.end("Not Found");
                return;
            }

            const authCode = reqURL.searchParams.get("code");
            const error = reqURL.searchParams.get("error");

            if (error) {
                res.writeHead(400);
                res.end(`Authorization Failed: ${error}`);
                server.close();
                reject(new Error(`Authorization Failed: ${error}`));
                return;
            }

            if (!authCode) {
                res.writeHead(400);
                res.end("Missing authorization code");
                return;
            }

            res.writeHead(200, { "Content-type": "text/htmll; charset=utf-8" });
            res.end("<h2>Authorization complete.</h2><p>You can close this tab and return to the terminal.</p>");
            server.close();
            resolve(authCode);
        });

        server.listen(port, function() {
            console.log("Open this URL in your browser to authorize access.");
            console.log(authURL, "\n");
        })
    });

    const {tokens} = await oauth2Client.getToken(code as string);
    oauth2Client.setCredentials(tokens);
    return oauth2Client;
}

async function fetchVideosByRating(youtube: any, myRating: string) {
    const videos = [];
    let pageToken = undefined;

    do {
        const pageSize = Math.min(50, MAX_ITEMS - videos.length);
        const res: any = await youtube.videos.list({
            part: ["snippet", "contentDetails"],
            myRating,
            maxResults: pageSize,
            pageToken
        });

        const items: any = res.data.items ?? [];
        for (const item of items) {
            videos.push({
                id: item.id,
                title: item.snippet?.title ?? "Undefined",
                channelTitle: item.snippet?.channelTitle ?? "Unknown Channel",
                publishedAt: item.snippet?.publishedAt ?? null,
                duration: item.contentDetails?.duration ?? null
            })
        }

        pageToken = videos.length < MAX_ITEMS ? res.data.nextPageToken : undefined;
    } while (pageToken);

    return videos;
}

async function getLikedDislikedVideosFromYoutube() {
  const auth = await authorize();
  const youtube = google.youtube({ version: "v3", auth });

  console.log("Fetching liked videos...");
  const likedVideos = await fetchVideosByRating(youtube, "like");
  console.log(`Fetched ${likedVideos.length} liked videos.`);

  console.log("Fetching disliked videos...");
  const dislikedVideos = await fetchVideosByRating(youtube, "dislike");
  console.log(`Fetched ${dislikedVideos.length} disliked videos.`);

  const result = {
    "likedVideos": likedVideos,
    "dislikedVideos": dislikedVideos
  };

  return result;
};

export default getLikedDislikedVideosFromYoutube;