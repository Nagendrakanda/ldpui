import LinkItem from "../components/LinkItem";
import { ContentfulLinkSection } from "@/types/dynamicForm.types";

const LinkSection = ({ section }: { section: ContentfulLinkSection }) => {
  const sectionFields = section.fields;
  if (!sectionFields?.links) return null;

  return (
    <>
      {sectionFields.links.map((linkItem) => (
        <LinkItem key={linkItem.sys.id} linkItem={linkItem} />
      ))}
    </>
  );
};

export default LinkSection;
