import { LearningPathSection } from "@/features/learning-path/LearningPathSection";
import { SkillMapScreen } from "@/features/skill-map/SkillMapScreen";

/** One tab for both: the skill map first, then the learning path that grows it. */
export default function Page() {
  return (
    <>
      <SkillMapScreen />
      <LearningPathSection />
    </>
  );
}
