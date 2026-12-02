import { useLiveQuery } from "dexie-react-hooks";
import { loadStudyData, type StudyData } from "../api/study-data";

/** Updates itself when cards or reviews change. `undefined` until the first read completes. */
export function useStudyData(dayStart: number): StudyData | undefined {
  return useLiveQuery(() => loadStudyData(dayStart), [dayStart]);
}
