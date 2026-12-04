const fs = require("node:fs");
const path = require("node:path");
const publicFiles = require("./public-files.cjs");
const vm = require("node:vm");

const sourceTags = /  <script src="(curriculum(?:-[\w-]+)?\.js)"><\/script>\n/g;
function collect(root, library) {
  const sources = [...library.matchAll(sourceTags)].map(match => match[1]).filter(file => file !== "curriculum-tests.js");
  const context = vm.createContext({});
  for (const file of sources) vm.runInContext(fs.readFileSync(path.join(root, publicFiles.get(file)), "utf8"), context, { filename: file });
  const lessons = vm.runInContext(`[
    ...DEFAULT_CURRICULUM, ...EXTENDED_MODULES, ...ADVANCED_CURRICULUM_EXPANSION,
    ...NEW_EXPANDED_CURRICULUM, ...CPP_EXPANDED_CURRICULUM, ...MEGA_EXPANDED_CURRICULUM,
    ...RUST_RESOURCES_CURRICULUM, ...GO_AI_SECURITY_CURRICULUM, ...FOUNDATION_CURRICULUM
  ]`, context);
  const selected = new Map();
  for (const lesson of lessons) {
    const previous = selected.get(lesson.id);
    if (!previous || ((lesson.glossary || lesson.matchingPairs) && !(previous.glossary || previous.matchingPairs))) {
      selected.set(lesson.id, lesson);
    }
  }
  const groups = new Map();
  for (const lesson of selected.values()) {
    if (!groups.has(lesson.track)) groups.set(lesson.track, []);
    groups.get(lesson.track).push(lesson);
  }
  return {selected, groups};
}
function domainIndex(lessons) {
  const groups = Object.create(null);
  for (const lesson of catalogInventory(lessons)) (groups[lesson.track] ||= []).push(lesson.id);
  return groups;
}
function catalogInventory(entries) {
  const {normalizeCurriculum, sortLessonsCanonical} = require("../frontend/library/library-directory.js");
  return normalizeCurriculum([...entries].map(lesson => ({id:lesson.id,track:lesson.track,unit:lesson.unit,title:lesson.title,level:lesson.level,order:lesson.order})))
    .sort(sortLessonsCanonical)
    .map(({id,track,unit,title,level}) => ({id,track,unit,title,level}));
}
module.exports = {sourceTags, collect, domainIndex, catalogInventory};
