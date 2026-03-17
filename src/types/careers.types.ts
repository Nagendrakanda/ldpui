export interface CareersAction {
  fields: {
    url: string;
    title?: string;
  };
}

export interface CareersData {
  actions: CareersAction[];
}

export interface CareersProps {
  actions: CareersAction[];
  data: CareersData;
}
