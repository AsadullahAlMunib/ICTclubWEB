-- Optional demo seed (local development only — never run on production).
-- No user accounts or passwords are seeded.
INSERT OR IGNORE INTO badges (id, name, description) VALUES
  ('badge-problem-solver', 'Problem Solver', 'Solved 25 practice problems'),
  ('badge-team-player', 'Team Player', 'Joined 3 team projects'),
  ('badge-perfect-month', 'Perfect Month', '100% attendance in a month'),
  ('badge-code-reviewer', 'Code Reviewer', 'Reviewed 10 submissions'),
  ('badge-event-star', 'Event Star', 'Attended 10 events'),
  ('badge-mentor', 'Mentor', 'Helped 5 junior members');
