import express from "express";
import http from "https";

const server = express();
const SERVER_PORT = 3000;
const url = "https://time.com";

const sanitizeContent = (input) =>
  input.replace(/<[^>]*>/g, " ")
       .replace(/&amp;/g, "&")
       .replace(/\s+/g, " ")
       .trim();

const retrieveArticles = (htmlContent) => {
  const linkPattern =
    /<a[^>]+href="(https?:\/\/time\.com\/\d+[^"]*|\/\d+[^"]*)"[^>]*>([\s\S]+?)<\/a>/gi;

  const articles = [];
  const processedLinks = new Set();
  let result;

  while ((result = linkPattern.exec(htmlContent)) && articles.length < 6) {
    let articleUrl = result[1].startsWith("/") ? url + result[1] : result[1];
    if (processedLinks.has(articleUrl)) continue;

    const articleTitle = sanitizeContent(result[2]);
    if (!articleTitle || articleTitle.length < 5) continue;

    processedLinks.add(articleUrl);
    articles.push({ title: articleTitle, link: articleUrl });
  }

  return articles;
};

server.get("/getTimeStories", (request, response) => {
  http.get(url, (siteResponse) => {
    let htmlData = "";

    siteResponse.on("data", (segment) => (htmlData += segment));
    siteResponse.on("end", () => {
      try {
        const extractedArticles = retrieveArticles(htmlData);
        console.log("Articles found:", extractedArticles); // For debugging
        response.json(extractedArticles);
      } catch (error) {
        response.status(500).json({ error: "Content processing error", details: String(error) });
      }
    });
  }).on("error", (error) => {
    response.status(500).json({ error: "Network request error", details: String(error) });
  });
});

server.listen(SERVER_PORT, () => {
  console.log(`Application running at http://localhost:${SERVER_PORT}/getTimeStories`);
});