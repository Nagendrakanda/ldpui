import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import { SectionLayout27Props, Form } from "@/types/survey.types";
import "@/styles/Survey.css";
import { UITexts } from "@/utils/constants";

export default function RadioAndDropdownLayout({
  currentStep,
  formData,
  handleChange,
  renderButton = null,
}: Readonly<SectionLayout27Props>) {
  const handleRadioChange =
    (fieldSlug: string) =>
    (e: React.ChangeEvent<HTMLInputElement>): void => {
      handleChange(fieldSlug, e.target.value);
    };
  const renderLabel = (text: string) => {
    const parts = text.split("<&&>");

    return (
      <>
        {parts.map((part, index) => {
          if (index === 1) {
            return <b key={index + 1}>{part}</b>;
          }
          return <span key={index + 1}>{part}</span>;
        })}
      </>
    );
  };

  return (
    <div className="my-3 text-body">
      <div className="">
        <div className="mb-2">
          <p className="customh2 text-h2 text-primary fw-semibold survey-step-title">
            {currentStep.title}
          </p>
          {currentStep.description && (
            <div className="mb-3">
              {documentToReactComponents(currentStep.description)}
            </div>
          )}
        </div>

        {currentStep.forms?.map((form: Form, formIdx: number) => {
          const field = form.fields;
          const fieldSlug = field.slug;

          // Radio buttons for binary options
          if (
            field.fieldType === UITexts.select &&
            field.options?.length === 2
          ) {
            return (
              <div className="mb-4" key={`${fieldSlug}-${formIdx}`}>
                {field.placeholder && (
                  <p
                    className="mb-3"
                    id={`${fieldSlug}-${UITexts.description}`}
                  >
                    {field.placeholder}
                  </p>
                )}

                <fieldset>
                  <legend className="visually-hidden">{field.label}</legend>

                  <div aria-labelledby={`${fieldSlug}-${UITexts.description}`}>
                    {field.options.map((option: string, optIdx: number) => (
                      <div
                        className="form-check"
                        key={`${fieldSlug}-${optIdx}`}
                      >
                        <input
                          className="form-check-input"
                          type="radio"
                          name={fieldSlug}
                          id={`${fieldSlug}-${optIdx}`}
                          value={option}
                          checked={formData[fieldSlug] === option}
                          onChange={(e) =>
                            handleChange(fieldSlug, e.target.value)
                          }
                          required={field.required}
                        />
                        <label
                          className="form-check-label"
                          htmlFor={`${fieldSlug}-${optIdx}`}
                        >
                          {option}
                        </label>
                      </div>
                    ))}
                  </div>
                </fieldset>

                {field.required && <input type="hidden" aria-required="true" />}

                {formData[fieldSlug] === field.options[1] &&
                  (() => {
                    const nestedField = currentStep.forms?.find(
                      (f: Form) =>
                        f.fields.fieldType === UITexts.select &&
                        f.fields.options &&
                        f.fields.options.length > 2 &&
                        f.fields.slug !== fieldSlug,
                    );

                    if (nestedField) {
                      const nestedFieldSlug = nestedField.fields.slug;
                      const nestedFieldLabel = nestedField.fields.label;

                      return (
                        <section
                          className="ms-0 mt-3 ps-2 py-3 col-12 form-container nested-radio-container"
                          key={`${nestedFieldSlug}-${formIdx}`}
                          aria-label={`${UITexts.additionsOptions} ${field.options[1]}`}
                        >
                          <fieldset className="border-0 p-0 m-0">
                            <legend className="visually-hidden">
                              {nestedFieldLabel}
                            </legend>

                            {nestedField.fields.options?.map(
                              (option: string, optIdx: number) => (
                                <div
                                  className="form-check"
                                  key={`${nestedFieldSlug}-${optIdx}`}
                                >
                                  <input
                                    className="form-check-input d-inline-block"
                                    type="radio"
                                    name={nestedFieldSlug}
                                    id={`${nestedFieldSlug}-${optIdx}`}
                                    value={option}
                                    checked={
                                      formData[nestedFieldSlug] === option
                                    }
                                    onChange={handleRadioChange(
                                      nestedFieldSlug,
                                    )}
                                    required={nestedField.fields.required}
                                  />

                                  <label
                                    className="form-check-label pb-1"
                                    htmlFor={`${nestedFieldSlug}-${optIdx}`}
                                  >
                                    {renderLabel(option)}
                                  </label>
                                </div>
                              ),
                            )}
                          </fieldset>
                        </section>
                      );
                    }
                    return null;
                  })()}
              </div>
            );
          }

          // Confirmation checkbox for single option
          if (
            field.fieldType === UITexts.select &&
            field.options?.length === 1
          ) {
            return (
              <div
                className="form-check my-4"
                key={`${field.fieldType}-${formIdx}`}
              >
                <input
                  className="form-check-input"
                  type="checkbox"
                  id={fieldSlug}
                  checked={!!formData[fieldSlug]}
                  onChange={(e) => handleChange(fieldSlug, e.target.checked)}
                  aria-required={field.required}
                  aria-describedby={
                    field.placeholder ? `${fieldSlug}-help` : undefined
                  }
                />
                <label className="form-check-label" htmlFor={fieldSlug}>
                  {field.options[0]}
                </label>
                {field.placeholder && (
                  <div id={`${fieldSlug}-help`} className="form-text">
                    {field.placeholder}
                  </div>
                )}
              </div>
            );
          }

          return null;
        })}
      </div>

      {renderButton}
    </div>
  );
}
