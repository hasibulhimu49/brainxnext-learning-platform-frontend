import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import HeroBand from "@/components/common/HeroBand";
import Icon from "@/components/common/Icon";
import { QueryStatus } from "@/components/common/QueryStatus";
import CareerMatchCard from "@/components/roadmap/CareerMatchCard";
import CareerQuestion from "@/components/roadmap/CareerQuestion";
import { Button } from "@/components/ui/button";
import { CAREER_QUIZ } from "@/constants/career";
import usePageTitle from "@/hooks/usePageTitle";
import { compareLink } from "@/lib/careerCompare";
import { formatAnswers, hoursPerWeek, matchCareers, parseAnswers } from "@/lib/careerMatch";
import { usePaths } from "@/queries/paths";
import { useCareerStore } from "@/stores/careerStore";
import type { LearningPath } from "@/types/path";

const Intro = ({ onStart }: { onStart: () => void }) => (
  <div className="card flex flex-col items-center gap-5 p-7 text-center sm:p-10">
    <span className="flex h-14 w-14 items-center justify-center rounded-[18px] bg-chip text-brand">
      <Icon name="explore" size={30} />
    </span>
    <div className="flex flex-col gap-2">
      <h2 className="m-0 font-display text-[clamp(21px,2.8vw,26px)] font-extrabold text-ink">Not sure what to learn next?</h2>
      <p className="m-0 max-w-130 text-[14.5px] leading-relaxed text-muted">
        Answer {CAREER_QUIZ.length} quick questions about what you enjoy and how much time you have. We&apos;ll suggest the roadmaps that
        fit you best, and tell you why. It takes about two minutes, and there are no wrong answers.
      </p>
    </div>
    <Button variant="primary" size="none" onClick={onStart} className="rounded-[13px] px-6 py-3.5 text-[14.5px]">
      Start the quiz
      <Icon name="arrow_forward" size={18} />
    </Button>
  </div>
);

const Result = ({ paths, answers, onRetake }: { paths: LearningPath[]; answers: number[]; onRetake: () => void }) => {
  const matches = matchCareers(paths, answers);
  const hours = hoursPerWeek(answers);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="m-0 font-display text-[clamp(21px,2.8vw,26px)] font-extrabold text-ink">
            {matches.length ? "Your best matches" : "We couldn't find a clear match"}
          </h2>
          <p className="m-0 text-[14px] leading-relaxed text-muted">
            {matches.length
              ? "A starting point, not a final answer. Open a roadmap to see what the job is like and what you'd learn."
              : "Your answers didn't point strongly to one of our roadmaps. Have a look through all of them; one may still click."}
          </p>
        </div>
        <Button variant="outline" size="md" onClick={onRetake} className="whitespace-nowrap">
          <Icon name="replay" size={17} />
          Retake the quiz
        </Button>
      </div>

      {matches.length > 0 && (
        <div className="grid grid-cols-1 gap-5 min-[1000px]:grid-cols-3">
          {matches.map((m, i) => (
            <CareerMatchCard key={m.path.id} match={m} hours={hours} rank={i + 1} />
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2.5">
        {matches.length >= 2 && (
          <Link to={compareLink(matches.map((m) => m.path.id))} className="btn btn-outline w-max rounded-xl px-5 py-3 text-[13.5px]">
            <Icon name="compare_arrows" size={17} />
            Compare these
          </Link>
        )}
        <Link to="/paths" className="btn btn-outline w-max rounded-xl px-5 py-3 text-[13.5px]">
          <Icon name="route" size={17} />
          Browse all roadmaps
        </Link>
      </div>

      <div className="flex items-start gap-3 rounded-[18px] border border-line bg-surface2 px-5 py-4">
        <Icon name="volunteer_activism" size={20} className="mt-px flex-none text-brand" />
        <p className="m-0 text-[13.5px] leading-relaxed font-semibold text-muted">
          Feeling unsure about your career is normal: most people change direction at least once. Pick one step and start; you can always
          switch later. Want to talk it through?{" "}
          <Link to="/support" className="font-extrabold">
            Contact our team
          </Link>
          .
        </p>
      </div>
    </div>
  );
};

/** The quiz itself: intro, one question at a time, then the result. Answers live in `?a=`. */
const CareerFinderView = ({ paths }: { paths: LearningPath[] }) => {
  const [params, setParams] = useSearchParams();
  const answers = parseAnswers(params.get("a"));
  const [started, setStarted] = useState(answers.length > 0);
  const step = answers.length;
  const question = CAREER_QUIZ[step];
  const saveQuiz = useCareerStore((s) => s.saveQuiz);

  const setAnswers = (next: number[], replace = false) => setParams(next.length ? { a: formatAnswers(next) } : {}, { replace });
  const retake = () => {
    setAnswers([], true);
    setStarted(true);
  };

  if (!started) return <Intro onStart={() => setStarted(true)} />;
  if (!question) return <Result paths={paths} answers={answers} onRetake={retake} />;
  return (
    <CareerQuestion
      key={question.id}
      question={question}
      index={step}
      total={CAREER_QUIZ.length}
      onAnswer={(option) => {
        const next = [...answers, option];
        // a quiz finished here is remembered, with its hours as the plan's pace (F-015). Opening a result link
        // (shared, or "See my quiz results") changes nothing.
        if (next.length === CAREER_QUIZ.length) saveQuiz(next, hoursPerWeek(next));
        setAnswers(next);
      }}
      onBack={() => setAnswers(answers.slice(0, -1), true)}
    />
  );
};

/** /paths/find — the career quiz (F-014). Suggests published roadmaps from their quiz traits. */
const CareerFinder = () => {
  usePageTitle("Find your roadmap");
  const paths = usePaths();
  return (
    <>
      <HeroBand>
        <span className="text-[12px] font-extrabold tracking-[0.12em] text-[#8FD8E8]">CAREER QUIZ</span>
        <h1 className="m-0 font-display text-[clamp(30px,4.4vw,46px)] font-extrabold tracking-[-0.02em] text-white">
          Find your <span className="text-grad-hero">roadmap</span>
        </h1>
        <p className="m-0 text-[15.5px] leading-relaxed text-[#C9DAEC]">
          Final year and not sure what's next? A few years into a job and thinking of switching? Start here.
        </p>
      </HeroBand>
      <section className="bg-page px-4.5 py-14 sm:px-6">
        <div className="mx-auto max-w-310">
          <Link to="/paths" className="mb-4 inline-flex w-max items-center gap-1 text-[13px] font-bold text-soft hover:text-brand">
            <Icon name="arrow_back" size={16} />
            All roadmaps
          </Link>
          <div className="mx-auto max-w-180 has-[article]:max-w-none">
            <QueryStatus query={paths}>{(list) => <CareerFinderView paths={list} />}</QueryStatus>
          </div>
        </div>
      </section>
    </>
  );
};

export default CareerFinder;
