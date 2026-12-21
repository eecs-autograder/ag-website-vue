<template>
  <div id="expected-student-files-component">
    <div class="new-pattern-side">
      <div class="new-pattern-container">
        <div id="new-expected-file-pattern">
          <create-expected-student-file
            ref="create_expected_student_file"
            :project="project"
          >
          </create-expected-student-file>
        </div>
      </div>
    </div>

    <div class="existing-patterns">
      <div class="existing-patterns-title"> Expected Student Files </div>
      <div class="list-of-patterns-container">
        <div v-for="file of expected_student_files" :key="file.pk">
          <single-expected-student-file :expected_student_file="file">
          </single-expected-student-file>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import {
  ExpectedStudentFile,
  ExpectedStudentFileObserver,
  Project,
} from "ag-client-typescript";
import CreateExpectedStudentFile from "@/components/project_admin/expected_student_files/create_expected_student_file.vue";
import SingleExpectedStudentFile from "@/components/project_admin/expected_student_files/single_expected_student_file.vue";
import Tooltip from "@/components/tooltip.vue";
import { deep_copy } from "@/utils";
import { PropType, computed, defineComponent } from "vue";

export default defineComponent({
  name: "ExpectedStudentFiles",
  components: {
    CreateExpectedStudentFile,
    SingleExpectedStudentFile,
    Tooltip,
  },
  props: {
    project: {
      type: Object as PropType<Project>,
      required: true,
    },
  },
  setup(props) {
    const expected_student_files = computed(
      (): ReadonlyArray<Readonly<ExpectedStudentFile>> => {
        return props.project.expected_student_files;
      },
    );

    return {
      expected_student_files,
    };
  },
});
</script>

<style lang="scss" scoped>
@import "@/styles/colors.scss";

* {
  box-sizing: border-box;
}

#expected-student-files-component {
  margin: 0.5rem;
}

#new-expected-file-pattern {
  color: black;
  padding: 0.625rem 1.5rem;
  border-radius: 3px;
  background-color: hsl(220, 30%, 95%);
  border: 2px solid hsl(220, 30%, 94%);
}

.new-pattern-side,
.existing-patterns {
  display: block;
}

.new-pattern-title,
.existing-patterns-title {
  font-size: 1.125rem;
  font-weight: bold;
  padding: 0.25rem;
}

.existing-patterns-title {
  margin-top: 0.75rem;
}

@media only screen and (min-width: 800px) {
  .new-pattern-side,
  .existing-patterns {
    display: inline-block;
    vertical-align: top;
  }

  .new-pattern-side {
    width: 35%;
  }

  .existing-patterns {
    width: 65%;
    box-sizing: border-box;
    padding-left: 1.5rem;
  }

  .existing-patterns-title {
    margin-top: 0;
  }
}
</style>
