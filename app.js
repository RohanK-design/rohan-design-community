"use strict";

const STORAGE_KEY = "rkposts";
const MAX_POSTS = 100;
const MAX_NAME_LENGTH = 80;
const MAX_TEXT_LENGTH = 2000;
const MAX_COMMENT_LENGTH = 500;
const feed = document.getElementById("feed");
const form = document.getElementById("post-form");
const status = document.getElementById("status");
let canPersist = true;
let posts = loadPosts();

function isValidPost(post) {
  return post !== null && typeof post === "object" &&
    typeof post.name === "string" && post.name.length <= MAX_NAME_LENGTH &&
    typeof post.text === "string" && post.text.length > 0 && post.text.length <= MAX_TEXT_LENGTH &&
    Number.isSafeInteger(post.likes) && post.likes >= 0 &&
    Array.isArray(post.comments) && post.comments.length <= MAX_POSTS &&
    post.comments.every(comment => typeof comment === "string" && comment.length <= MAX_COMMENT_LENGTH);
}

function loadPosts() {
  let saved;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    canPersist = false;
    status.textContent = "Browser storage is unavailable; changes will not be saved.";
    return [];
  }
  if (saved === null) return [];

  try {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new TypeError("Saved posts must be a list.");
    if (parsed.length > MAX_POSTS || !parsed.every(isValidPost)) {
      canPersist = false;
      status.textContent = "Saved posts contain invalid data. They are not being changed; clear this site's saved data to start fresh.";
      return [];
    }
    return parsed;
  } catch {
    canPersist = false;
    status.textContent = "Saved posts could not be read. They are not being changed; clear this site's saved data to start fresh.";
    return [];
  }
}

function savePosts() {
  if (!canPersist) return false;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
    return true;
  } catch {
    canPersist = false;
    status.textContent = "Browser storage is unavailable or full; changes will not be saved.";
    return false;
  }
}

function makeElement(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function render() {
  const fragment = document.createDocumentFragment();
  posts.forEach((post, index) => {
    const article = makeElement("article", undefined, "card post");
    article.append(makeElement("strong", post.name || "Guest"));
    article.append(makeElement("p", post.text));

    const actions = makeElement("div", undefined, "actions");
    const likeButton = makeElement("button", `❤️ ${post.likes}`);
    likeButton.type = "button";
    likeButton.dataset.action = "like";
    likeButton.dataset.index = String(index);
    likeButton.setAttribute("aria-label", `Like post by ${post.name || "Guest"}; ${post.likes} likes`);
    const commentButton = makeElement("button", "💬 Comment");
    commentButton.type = "button";
    commentButton.dataset.action = "comment";
    commentButton.dataset.index = String(index);
    actions.append(likeButton, commentButton);
    article.append(actions);

    post.comments.forEach(comment => article.append(makeElement("p", `💬 ${comment}`, "muted comment")));
    fragment.append(article);
  });
  feed.replaceChildren(fragment);
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const nameInput = document.getElementById("name");
  const textInput = document.getElementById("text");
  const name = nameInput.value.trim().slice(0, MAX_NAME_LENGTH) || "Guest";
  const text = textInput.value.trim().slice(0, MAX_TEXT_LENGTH);
  if (!text) {
    textInput.focus();
    return;
  }
  if (posts.length >= MAX_POSTS) {
    status.textContent = `This browser has reached the ${MAX_POSTS}-post limit. Clear saved site data to start over.`;
    return;
  }
  posts.unshift({ name, text, likes: 0, comments: [] });
  savePosts();
  render();
  textInput.value = "";
  status.textContent ||= "Post added.";
});

feed.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button || !feed.contains(button)) return;
  const index = Number(button.dataset.index);
  if (!Number.isSafeInteger(index) || index < 0 || index >= posts.length) return;
  const post = posts[index];

  if (button.dataset.action === "like") {
    if (post.likes < Number.MAX_SAFE_INTEGER) post.likes += 1;
  } else if (button.dataset.action === "comment") {
    const comment = window.prompt("Write a comment:");
    if (comment === null) return;
    const text = comment.trim().slice(0, MAX_COMMENT_LENGTH);
    if (!text) return;
    if (post.comments.length >= MAX_POSTS) {
      status.textContent = "This post has reached the comment limit.";
      return;
    }
    post.comments.push(text);
  } else {
    return;
  }

  savePosts();
  render();
  if (canPersist) status.textContent = "Changes saved in this browser.";
});

render();
