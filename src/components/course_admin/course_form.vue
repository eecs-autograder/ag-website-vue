<template>
  <validated-form
    ref="form"
    class="course-form"
    aria-label="Course settings"
    @submit="submit"
    @form_validity_changed="$emit('form_validity_changed', $event)"
  >
    <div class="form-field-wrapper">
      <label class="label" :for="`course-name-${label_uuid}`">
        Course name
      </label>
      <validated-input
        ref="course_name_input"
        v-model="d_form_data.name"
        input_style="width: 100%;
                                    max-width: 500px;"
        :validators="[is_not_empty]"
        :aria_required="true"
        :input_id="`course-name-${label_uuid}`"
      >
      </validated-input>
    </div>

    <div class="form-field-wrapper">
      <label class="label" :for="`course-subtitle-${label_uuid}`">
        Course subtitle
        <tooltip width="large" placement="top">
          A more descriptive course title, such as "Programming and Intro Data
          Structures"
        </tooltip>
      </label>
      <ValidatedInput
        ref="subtitle"
        v-model="d_form_data.subtitle"
        input_style="width: 100%;
                                    max-width: 500px;"
        :validators="[]"
        :input_id="`course-subtitle-${label_uuid}`"
      >
      </ValidatedInput>
    </div>

    <div class="form-field-wrapper">
      <label class="label" :for="`semester-${label_uuid}`"> Semester </label>
      <div>
        <select
          data-testid="semester"
          v-model="d_form_data.semester"
          class="select"
          :id="`semester-${label_uuid}`"
        >
          <option
            v-for="(semester, index) of semesters"
            :key="index"
            :value="semester"
            >{{ semester }}</option
          >
        </select>
      </div>
    </div>

    <div class="form-field-wrapper">
      <label class="label" :for="`course-year-${label_uuid}`"> Year </label>
      <ValidatedInput
        ref="course_year_input"
        v-model="d_form_data.year"
        input_style="width: 65px;"
        :validators="[
          is_not_empty,
          is_number,
          is_integer,
          is_valid_course_year,
        ]"
        :from_string_fn="string_to_num"
        :input_id="`course-year-${label_uuid}`"
      >
      </ValidatedInput>
    </div>

    <div class="form-field-wrapper">
      <label class="label" :for="`num-late-days-${label_uuid}`">
        Late day tokens per student
        <tooltip width="large" placement="top">
          When a project's hard deadline (and a student's extension, if any) has
          passed, students with late day tokens can continue to submit after the
          hard deadline. <br /><br />
          Tokens are used automatically the first time a student submits after a
          project's hard deadline. <br /><br />
          Using one token will allow a student to submit until 24 hours after
          the hard deadline.
        </tooltip>
      </label>
      <ValidatedInput
        ref="course_late_days_input"
        v-model="d_form_data.num_late_days"
        input_style="width: 50px;"
        :validators="[is_not_empty, is_number, is_integer, is_non_negative]"
        :from_string_fn="string_to_num"
        :input_id="`num-late-days-${label_uuid}`"
      >
      </ValidatedInput>
    </div>

    <div class="form-field-wrapper">
      <label class="label" :for="`allowed-guest-domain-${label_uuid}`">
        Guest usernames must end with
        <tooltip width="large" placement="top">
          If "Anyone with the link can submit" is checked in a project's
          settings, users not in the roster (guests) can only submit if their
          username ends with the string here. <br />
          For example, specifying "@umich.edu" here would only allow guests from
          that domain.
        </tooltip>
      </label>
      <ValidatedInput
        ref="allowed_guest_domain"
        v-model="d_form_data.allowed_guest_domain"
        :validators="[]"
        input_style="width: 200px;"
        :input_id="`allowed-guest-domain-${label_uuid}`"
      >
      </ValidatedInput>
    </div>

    <slot></slot>
  </validated-form>
</template>

<script lang="ts">
import { Course, Semester } from "ag-client-typescript";
import { GlobalData } from "@/app.vue";
import Tooltip from "@/components/tooltip.vue";
import ValidatedForm from "@/components/validated_form.vue";
import ValidatedInput, {
  ValidatedInputExposed,
} from "@/components/validated_input.vue";
import { format_datetime_short, generate_uid } from "@/utils";
import {
  is_integer,
  is_non_negative,
  is_not_empty,
  is_number,
  make_min_value_validator,
  string_to_num,
} from "@/validators";
import {
  PropType,
  inject,
  ref,
  computed,
  Ref,
  nextTick,
  watch,
  defineComponent,
} from "vue";

export class CourseFormData {
  name: string;
  semester: Semester | null;
  year: number | null;
  subtitle: string;
  num_late_days: number;
  allowed_guest_domain: string;
  constructor({
    name = "",
    semester = Semester.fall,
    year = new Date().getFullYear(),
    subtitle = "",
    num_late_days = 0,
    allowed_guest_domain = "",
  }: Partial<CourseFormData> = {}) {
    this.name = name;
    this.semester = semester;
    this.year = year;
    this.subtitle = subtitle;
    this.num_late_days = num_late_days;
    this.allowed_guest_domain = allowed_guest_domain;
  }
}

export default defineComponent({
  name: "CourseForm",
  components: {
    Tooltip,
    ValidatedForm,
    ValidatedInput,
  },
  props: {
    course: {
      type: [Course, CourseFormData] as PropType<Course | null>,
      default: null,
    },
  },
  emits: ["submit", "form_validity_changed"],
  setup(props, { emit }) {
    const course_name_input = ref(null) as Ref<ValidatedInputExposed | null>;

    const d_globals = inject<GlobalData>("globals", new GlobalData());

    const d_form_data = ref(new CourseFormData());

    const semesters = ref([
      Semester.fall,
      Semester.winter,
      Semester.spring,
      Semester.summer,
    ]);

    const is_valid_course_year = make_min_value_validator(2000);

    const label_uuid = computed(() => {
      return generate_uid();
    });

    const on_course_changed = (new_value: Course | null) => {
      d_form_data.value = new CourseFormData(new_value ?? {});
    };

    const created = () => {
      if (props.course === null) {
        const split_username = d_globals.current_user!.username.split("@");
        const current_user_domain =
          split_username.length === 2 ? "@" + split_username[1] : "";
        d_form_data.value = new CourseFormData({
          allowed_guest_domain: current_user_domain,
        });
      } else {
        d_form_data.value = new CourseFormData(props.course);
      }
      void nextTick(() => {
        (<ValidatedInputExposed>course_name_input.value).focus();
      });
    };

    const submit = () => {
      emit("submit", d_form_data.value);
    };

    created();

    watch(() => props.course, on_course_changed);

    return {
      d_globals,
      d_form_data,
      semesters,
      Semester,
      is_non_negative,
      is_not_empty,
      is_integer,
      is_number,
      is_valid_course_year,
      string_to_num,
      format_datetime_short,
      label_uuid,
      on_course_changed,
      submit,
      course_name_input,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/forms.scss" as *;
</style>
