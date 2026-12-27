-- The speaker profile shown on the public page, editable from admin. A single
-- row (id is pinned to 1) rather than key/value pairs, so a save is one atomic
-- update. Seeded with placeholders: fill it in at /admin/profile after the
-- first deploy.
-- photo_version 0 means no uploaded photo: the page falls back to /avatar.svg.
-- site_url is the speaker's main site; blank hides the "Return to Home" link.
CREATE TABLE profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  site_url TEXT NOT NULL DEFAULT '',
  links TEXT NOT NULL DEFAULT '[]',
  photo_version INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO profile (id, name, tagline, bio, location, site_url, links) VALUES (
  1,
  'Your Name',
  'What you do',
  'A sentence or two about you. Edit this at /admin/profile.',
  '',
  '',
  '[]'
);
