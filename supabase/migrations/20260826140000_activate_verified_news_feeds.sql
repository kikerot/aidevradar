-- Activate verified official RSS feeds (GET 200 checked 2026-08-26).
-- Never invent URLs: only hosts previously verified in docs/news/sources.md.

update public.news_sources set
  feed_url = 'https://blog.cloudflare.com/rss/',
  source_url = 'https://blog.cloudflare.com/',
  active = true,
  fetch_method = 'RSS',
  notes = 'Verified 2026-08-26 GET 200 blog.cloudflare.com/rss/',
  updated_at = now()
where slug = 'cloudflare'
  and (feed_url is null or feed_url = 'https://blog.cloudflare.com/rss/');

update public.news_sources set
  feed_url = 'https://github.blog/feed/',
  source_url = 'https://github.blog/',
  active = true,
  fetch_method = 'RSS',
  notes = 'Verified 2026-08-26 GET 200 github.blog/feed/',
  updated_at = now()
where slug = 'github-blog'
  and (feed_url is null or feed_url = 'https://github.blog/feed/');

update public.news_sources set
  feed_url = 'https://developer.nvidia.com/blog/feed',
  source_url = 'https://developer.nvidia.com/blog/',
  domain = 'nvidia.com',
  active = true,
  fetch_method = 'RSS',
  notes = 'Verified 2026-08-26 GET 200 developer.nvidia.com/blog/feed',
  updated_at = now()
where slug = 'nvidia-developer'
  and (feed_url is null or feed_url = 'https://developer.nvidia.com/blog/feed');

update public.news_sources set
  feed_url = 'https://openai.com/blog/rss.xml',
  source_url = 'https://openai.com/blog/',
  active = true,
  fetch_method = 'RSS',
  notes = 'Verified 2026-08-26 GET 200 openai.com/blog/rss.xml',
  updated_at = now()
where slug = 'openai'
  and (feed_url is null or feed_url = 'https://openai.com/blog/rss.xml');
