import json

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile

import autograder.core.models as ag_models
import autograder.handgrading.models as hg_models
import autograder.utils.testing.model_obj_builders as obj_build

ADMIN = "smoke-e2e-admin@localtest.autograder.io"
STUDENT = "smoke-e2e-student@localtest.autograder.io"

course = obj_build.make_course()
project = obj_build.make_project(
    course=course, visible_to_students=True, guests_can_submit=True)

admin = User.objects.get_or_create(username=ADMIN)[0]
course.admins.add(admin)
student = User.objects.get_or_create(username=STUDENT)[0]
course.students.add(student)

obj_build.make_expected_student_file(project, pattern="big.py")
obj_build.make_instructor_file(project)

for i in range(3):
    suite = obj_build.make_ag_test_suite(project, name=f"Suite {i}")
    for j in range(3):
        case = obj_build.make_ag_test_case(suite, name=f"Case {i}{j}")
        obj_build.make_full_ag_test_command(case)

ag_models.MutationTestSuite.objects.validate_and_create(
    name="Mutation Suite", project=project, buggy_impl_names=["bug1", "bug2"])

rubric = hg_models.HandgradingRubric.objects.validate_and_create(
    project=project, show_grades_and_rubric_to_students=True)
for i in range(3):
    hg_models.Criterion.objects.validate_and_create(
        handgrading_rubric=rubric, short_description=f"Criterion {i}")

big_file = "\n".join(f"value_{i} = compute({i}, 'text')" for i in range(1500))
group = ag_models.Group.objects.validate_and_create(
    members=[student], project=project, check_group_size_limits=False)
submission = obj_build.make_finished_submission(
    group=group,
    submitted_files=[SimpleUploadedFile("big.py", big_file.encode())])
hg_models.HandgradingResult.objects.validate_and_create(
    submission=submission, group=group, handgrading_rubric=rubric)

print(json.dumps({
    "course_pk": course.pk, "project_pk": project.pk, "admin": ADMIN, "student": STUDENT}))
