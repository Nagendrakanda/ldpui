import LinkSection from "./LinkSection";
import { ContentfulLinkSection } from "@/types/dynamicForm.types";

const CardLinks = ({
  linkSection,
}: {
  linkSection: ContentfulLinkSection[];
}) => {
  if (!linkSection?.length) return null;

  return (
    <div className="mt-2">
      {linkSection.map((section) => (
        <LinkSection key={section.sys.id} section={section} />
      ))}
    </div>
  );
};

export default CardLinks;
