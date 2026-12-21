<template>
  <div v-if="d_loading" class="loading-centered">
    <div class="loading-large">
      <i class="fa fa-spinner fa-pulse" role="img" aria-label="Loading"></i>
    </div>
  </div>
  <main v-else id="course-list">
    <div v-if="d_can_create_courses" class="create-course-wrapper">
      <button
        type="button"
        class="flat-white-button"
        @click="d_show_create_course_modal = true"
        data-testid="show_create_course_modal_button"
      >
        <i class="fas fa-plus plus" aria-hidden="true"></i> New Course
      </button>

      <modal
        v-if="d_show_create_course_modal"
        ref="created_course_modal"
        @close="d_show_create_course_modal = false"
        :include_closing_x="!d_creating_course"
        :click_outside_to_close="!d_creating_course"
      >
        <div class="modal-header" role="heading" aria-level="1">New Course</div>
        <course-form
          ref="new_course_form"
          @submit="create_course"
          @form_validity_changed="d_new_course_form_is_valid = $event"
        >
          <APIErrors ref="create_course_api_errors"></APIErrors>
          <div class="modal-button-footer">
            <button
              type="submit"
              data-testid="create_course_button"
              class="save-button"
              :disabled="!d_new_course_form_is_valid || d_creating_course"
            >
              Save
            </button>
            <button
              type="button"
              data-testid="cancel_create_course_button"
              class="white-button"
              @click="d_show_create_course_modal = false"
              :disabled="d_creating_course"
            >
              Cancel
            </button>
          </div>
        </course-form>
      </modal>
    </div>
    <div v-if="courses_by_term.length === 0" id="not-enrolled-message">
      <div> You are not enrolled in any courses. </div>
    </div>
    <div v-else id="all-semesters">
      <div
        v-for="(current_term, index) of courses_by_term"
        :key="index"
        class="single-semester-container"
      >
        <div class="semester-name" role="heading" aria-level="1">
          {{ current_term.term.semester }} {{ current_term.term.year }}
        </div>
        <div class="courses-in-semester">
          <single-course
            v-for="course of current_term.course_list"
            :key="course.pk"
            class="course"
            :course="course"
            :is_admin="is_admin(course)"
          >
          </single-course>
        </div>
      </div>
    </div>
  </main>
</template>

<script lang="ts">
import { AllCourses, Course, Semester, User } from "ag-client-typescript";
import { GlobalData } from "@/app.vue";
import APIErrors from "@/components/api_errors.vue";
import CourseForm, {
  CourseFormData,
} from "@/components/course_admin/course_form.vue";
import SingleCourse from "@/components/course_list/single_course.vue";
import Modal from "@/components/modal.vue";
import { use_title } from "@/composables/use_title";
import {
  handle_api_errors_async,
  handle_global_errors_async,
  make_error_handler_func,
} from "@/error_handling";
import { assert_not_null, toggle } from "@/utils";
import {
  inject,
  Ref,
  ref,
  computed,
  onBeforeUnmount,
  defineComponent,
} from "vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";

interface Term {
  semester: Semester | null;
  year: number | null;
}

interface TermCourses {
  term: Term;
  course_list: Course[];
}

export default defineComponent({
  name: "CourseList",
  components: {
    APIErrors,
    CourseForm,
    Modal,
    SingleCourse,
  },
  setup() {
    use_title(() => "Courses | Autograder.io");
    const create_course_api_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const d_globals = inject<GlobalData>("globals", new GlobalData());

    const d_all_courses = ref(null) as Ref<AllCourses | null>;

    const d_can_create_courses = ref(false);

    const d_loading = ref(true);

    const d_show_create_course_modal = ref(false);

    const d_creating_course = ref(false);

    const d_new_course_form_is_valid = ref(false);

    const courses_by_term = computed((): TermCourses[] => {
      if (d_all_courses.value === null) {
        // istanbul ignore next
        return [];
      }
      const result: TermCourses[] = [];
      for (const course_list of Object.values(d_all_courses.value)) {
        for (const course of course_list) {
          const current_term: Term = {
            semester: course.semester,
            year: course.year,
          };
          let term_courses = result.find((item) =>
            terms_equal(item.term, current_term),
          );
          if (term_courses === undefined) {
            term_courses = {
              term: current_term,
              course_list: [],
            };
            result.push(term_courses);
          }
          const has_course =
            term_courses.course_list.find((item) => item.pk === course.pk) !==
            undefined;
          if (!has_course) {
            term_courses.course_list.push(course);
          }
        }
      }
      result.sort(term_descending);
      for (const term_courses of result) {
        term_courses.course_list.sort((course_a: Course, course_b: Course) =>
          course_a.name.localeCompare(course_b.name, undefined, {
            numeric: true,
          }),
        );
      }
      return result;
    });

    const created = handle_global_errors_async(async () => {
      d_all_courses.value = await Course.get_courses_for_user(
        d_globals.current_user!,
      );
      await d_globals.set_current_course(null);
      d_can_create_courses.value = await User.current_can_create_courses();
      Course.subscribe(observer);
      d_loading.value = false;
    });

    onBeforeUnmount(() => {
      Course.unsubscribe(observer);
    });

    const create_course = handle_api_errors_async(
      make_error_handler_func(create_course_api_errors),
    )((form_data: CourseFormData) => {
      return toggle(d_creating_course, "value", async () => {
        await Course.create(form_data);
        d_show_create_course_modal.value = false;
      });
    });

    const is_admin = (course: Course) => {
      assert_not_null(d_all_courses.value);
      return (
        d_all_courses.value.courses_is_admin_for.find(
          (item) => item.pk === course.pk,
        ) !== undefined
      );
    };

    const observer = {
      update_course_changed: (course: Course): void => {},
      update_course_created: (course: Course): void => {
        if (d_all_courses.value !== null) {
          d_all_courses.value.courses_is_admin_for.push(course);
        }
      },
    };

    void created();

    return {
      d_globals,
      d_all_courses,
      d_can_create_courses,
      d_loading,
      d_show_create_course_modal,
      d_creating_course,
      d_new_course_form_is_valid,
      courses_by_term,
      create_course,
      is_admin,
      create_course_api_errors,
    };
  },
});

function terms_equal(first: Term, second: Term) {
  return first.year === second.year && first.semester === second.semester;
}

function term_descending(
  term_courses_a: TermCourses,
  term_courses_b: TermCourses,
) {
  const semester_ordering = {
    [Semester.winter]: 1,
    [Semester.spring]: 2,
    [Semester.summer]: 3,
    [Semester.fall]: 4,
  };
  if (term_courses_a.term.year === term_courses_b.term.year) {
    const semester_a =
      term_courses_a.term.semester === null
        ? 0
        : semester_ordering[term_courses_a.term.semester];
    const semester_b =
      term_courses_b.term.semester === null
        ? 0
        : semester_ordering[term_courses_b.term.semester];
    return semester_b - semester_a;
  }
  const year_a =
    term_courses_a.term.year === null ? 0 : term_courses_a.term.year;
  const year_b =
    term_courses_b.term.year === null ? 0 : term_courses_b.term.year;
  return year_b - year_a;
}
</script>

<style lang="scss" scoped>
@use "@/styles/button_styles.scss" as *;
@use "@/styles/colors.scss" as *;
@use "@/styles/forms.scss" as *;
@use "@/styles/loading.scss" as *;
@use "@/styles/modal.scss" as *;
@use "@/styles/section_header.scss" as *;

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

#course-list {
  margin: 0 0.5rem;
}

.create-course-wrapper {
  margin: 0.75rem 0;
}

.semester-name {
  font-size: 1.25rem;
  margin: 0.5rem 0;
  font-weight: bold;

  @include section-header();
}

.course {
  margin-bottom: 1rem;
  width: 100%;
  max-width: 300px;

  @media only screen and (min-width: 700px) {
    display: inline-block;
    margin-right: 20px;
  }
}

#not-enrolled-message {
  padding: 1rem 0;
}
</style>
