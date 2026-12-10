import { LearningPathScreen } from "@/features/learning-path/LearningPathScreen";
import { SkillMapScreen } from "@/features/skill-map/SkillMapScreen";

/** One tab for both: the skill map first, then the learning path that grows it. */
export default function Page() {
  return (
    <>
      <SkillMapScreen />
      <section id="learning-path" className="mt-12 scroll-mt-6 border-t border-stone-200 pt-8">
        <LearningPathScreen />
      </section>
    </>
  );
}
