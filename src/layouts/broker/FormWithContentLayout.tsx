import React from "react";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import FormComponent from "@/components/FormComponent";
import "@/styles/DynamicForm.css";
import { FormWithContentProps } from "@/types/types";

export default function FormWithContentLayout({
  data,
}: Readonly<{
  data: FormWithContentProps;
}>) {
  const { title, description } = data;

  return (
    <div className="container-xxl">
      <div className="px-md-3 px-1">
        {/* info */}
        <div className=" mb-4 mb-md-0">
          {title && <h2 className="mb-3">{title}</h2>}
          {description && (
            <div className="text-body card-content mb-4 mt-4 broker-section">
              {documentToReactComponents(description)}
            </div>
          )}
        </div>

        {/* form */}
        <div className="mb-5">
          <FormComponent data={data} />
        </div>
      </div>
    </div>
  );
}
