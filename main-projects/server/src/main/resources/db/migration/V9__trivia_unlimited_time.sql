-- Allow unlimited time per question (0 = no time limit) for FNaF Trivia rooms
ALTER TABLE trivia_rooms DROP CONSTRAINT IF EXISTS trivia_rooms_time_per_question_check;
ALTER TABLE trivia_rooms
    ADD CONSTRAINT trivia_rooms_time_per_question_check
    CHECK (time_per_question = 0 OR time_per_question BETWEEN 10 AND 60);
