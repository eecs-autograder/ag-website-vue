<template>
  <div class="app">
    <dev-to-user-messages :messages="[]" />
    <div id="global-error-banner" v-show="d_global_error_count !== 0">
      <APIErrors
        ref="global_errors"
        id="global-api-errors"
        @num_errors_changed="d_global_error_count = $event"
      >
      </APIErrors>
    </div>
    <div v-if="d_loading" class="loading-fullscreen loading-large">
      <i class="fa fa-spinner fa-pulse" role="img" aria-label="Loading"></i>
    </div>
    <template v-else>
      <header id="banner">
        <nav id="breadcrumbs" aria-label="Breadcrumb">
          <ol>
            <li>
              <router-link to="/" id="home-logo"> Autograder.io </router-link>
            </li>
            <template v-if="globals.current_course !== null">
              <li class="breadcrumb-separator" aria-hidden="true"> - </li>
              <li>
                <router-link
                  :to="`/web/course/${globals.current_course.pk}`"
                  class="breadcrumb-link"
                >
                  <span>{{ globals.current_course.name }}</span>
                  {{ " "
                  }}<span v-if="globals.current_course.semester !== null">
                    {{ globals.current_course.semester }}
                  </span>
                  {{ " "
                  }}<span v-if="globals.current_course.year !== null">
                    {{ globals.current_course.year }}
                  </span>
                </router-link>
              </li>

              <li
                v-if="globals.user_roles.is_admin"
                class="breadcrumb-admin-link"
              >
                <router-link
                  :to="`/web/course_admin/${globals.current_course.pk}`"
                  class="breadcrumb-link"
                  aria-label="Course admin"
                >
                  <i class="fas fa-cog cog" aria-hidden="true"></i>
                </router-link>
              </li>

              <template v-if="globals.current_project !== null">
                <li class="breadcrumb-separator" aria-hidden="true"> - </li>
                <li>
                  <router-link
                    :to="`/web/project/${globals.current_project.pk}`"
                    class="breadcrumb-link"
                  >
                    {{ globals.current_project.name }}
                  </router-link>
                </li>

                <li
                  v-if="globals.user_roles.is_admin"
                  class="breadcrumb-admin-link"
                >
                  <router-link
                    :to="`/web/project_admin/${globals.current_project.pk}`"
                    class="breadcrumb-link"
                    aria-label="Project admin"
                  >
                    <i class="fas fa-cog cog" aria-hidden="true"></i>
                  </router-link>
                </li>
              </template>
            </template>
          </ol>
        </nav>
        <div id="right-side-icons">
          <a
            id="docs-icon"
            class="icon"
            aria-label="User Documentation"
            target="_blank"
            href="https://eecs-autograder.github.io/autograder.io/"
          >
            <i class="fas fa-book" aria-hidden="true"></i>
          </a>

          <a
            id="github-icon"
            class="icon"
            aria-label="GitHub"
            target="_blank"
            href="https://github.com/eecs-autograder/autograder.io"
          >
            <i class="fab fa-github" aria-hidden="true"></i>
          </a>

          <div v-if="globals.current_user === null" id="login-button-wrapper">
            <button
              @click="login"
              type="button"
              data-testid="login_button"
              class="blue-button"
            >
              Sign In
            </button>
          </div>
          <div v-else class="current-user-dropdown">
            <div class="dropdown-header" tabindex="0">
              <i class="fas fa-user" role="img" aria-label="Current User"></i>
            </div>
            <div class="menu">
              <div class="greeting"
                >Hi, {{ globals.current_user.first_name }}!</div
              >
              <div class="signed-in-as">Signed in as:</div>
              <div class="username">{{ globals.current_user.username }}</div>
              <div
                class="superuser-link"
                v-if="globals.current_user.is_superuser"
              >
                <router-link to="/web/superusers">
                  Superuser Dashboard
                </router-link>
              </div>
              <div class="sign-out-button-wrapper">
                <button
                  @click="logout"
                  data-testid="logout_button"
                  type="button"
                  class="flat-white-button"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>
      <main id="welcome" v-if="globals.current_user === null">
        <div class="welcome-text">Welcome!</div>
        <button
          type="button"
          ref="welcome_login_button"
          class="blue-button"
          @click="login"
        >
          Sign In
        </button>
      </main>
      <template v-else>
        <!-- Don't give this role=main. Let the top-level page components apply
             the appropriate structure. E.g., many of them have their own nav elements. -->
        <router-view></router-view>
      </template>
    </template>
  </div>
</template>

<script lang="ts">
import {
  Course,
  HttpClient,
  HttpError,
  Project,
  User,
  UserRoles,
} from "ag-client-typescript";
import APIErrors from "@/components/api_errors.vue";
import DevToUserMessages from "@/components/dev_to_user_messages.vue";
import { APIErrorsExposed } from "@/exposed_component_types/api_errors_exposed";
import {
  GlobalErrorsSubject,
  handle_global_errors_async,
} from "@/error_handling";
import { delete_all_cookies, get_cookie } from "./cookie";

/* IMPORTANT! How to use the provided globals:
@Inject({from: 'globals', default: new GlobalData()})
globals!: GlobalData;
// We need the provided globals to be one of our reactive data members,
// so we alias it here.
// ALWAYS ACCESS GLOBALS THROUGH THIS VARIABLE!
d_globals = this.globals;
*/
import {
  Ref,
  provide,
  ref,
  onBeforeUnmount,
  nextTick,
  defineComponent,
} from "vue";

export class GlobalData {
  current_user: User | null = null;
  current_course: Course | null = null;
  current_project: Project | null = null;

  // User roles for the current user for the current course.
  user_roles: UserRoles = new UserRoles({
    is_admin: false,
    is_staff: false,
    is_student: false,
    is_handgrader: false,
  });
  async set_current_course(course: Course | null) {
    if (course === null) {
      this.user_roles = new UserRoles({
        is_admin: false,
        is_staff: false,
        is_student: false,
        is_handgrader: false,
      });
      this.current_course = null;
    } else {
      this.user_roles = await User.get_current_user_roles(course.pk);
      this.current_course = course;
    }
    this.current_project = null;
  }
  async set_current_project(project: Project, course?: Course) {
    if (course === undefined) {
      course = await Course.get_by_pk(project.course);
    }

    // Setting the current course makes some HTTP requests and sets
    // current_project to null, so we need this call to finish before
    // we set the current project.
    await this.set_current_course(course);
    this.current_project = project;
  }
}

export const window_location = {
  assign: (url: string) => window.location.assign(url),
};

export default defineComponent({
  name: "App",
  components: {
    APIErrors,
    DevToUserMessages,
  },
  setup() {
    const global_errors = ref(null) as Ref<APIErrorsExposed | null>;

    const globals = ref(new GlobalData()) as Ref<GlobalData>;

    const d_global_error_count = ref(0);

    const d_loading = ref(true);

    const created = handle_global_errors_async(async () => {
      GlobalErrorsSubject.get_instance().subscribe(observer);
      try {
        // If no token is available, we want to just show the welcome
        // page and let the user click the sign in button to avoid login loops.
        if (get_cookie("token") !== null) {
          await login();
        }
      } finally {
        // If we encountered an error loading the current user,
        // we want that to be displayed.
        d_loading.value = false;
        await nextTick();
      }
    });

    onBeforeUnmount(() => {
      GlobalErrorsSubject.get_instance().unsubscribe(observer);
    });

    const login = handle_global_errors_async(async () => {
      const auth_token = get_cookie("token");
      if (auth_token !== null) {
        HttpClient.get_instance().authenticate(auth_token);
      }
      try {
        globals.value.current_user = await User.get_current();
      } catch (e) {
        if (!(e instanceof HttpError) || e.status !== 401) {
          throw e;
        }
        // If logging in with the available token didn't work, delete
        // the token so that the user can start a fresh auth flow.
        // If no token is available, start the auth flow.
        if (auth_token !== null) {
          delete_all_cookies();
        } else {
          const oauth_url =
            e.headers["www-authenticate"].split("Redirect_to: ")[1];
          window_location.assign(oauth_url);
        }
      }
    });

    const logout = () => {
      delete_all_cookies();
      globals.value.current_user = null;
    };

    const observer = {
      handle_error: (error: unknown): void => {
        const api_errors = global_errors.value as APIErrorsExposed | undefined;
        api_errors?.show_errors_from_response(error);
      },
    };

    provide("globals", globals.value);

    void created();

    return {
      globals,
      d_global_error_count,
      d_loading,
      login,
      logout,
      global_errors,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/button_styles.scss" as *;
@use "@/styles/colors.scss" as *;
@use "@/styles/global.scss" as *;
@use "@/styles/loading.scss" as *;
@use "@/styles/static_dropdown.scss" as *;

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

#banner {
  display: flex;
  justify-content: space-between;
  width: 100%;
  background-color: $banner-background-color;
}

$padding: 0.5rem;
$breadcrumb-font-size: 1.5rem;

#breadcrumbs {
  padding: $padding;
  font-size: $breadcrumb-font-size;
  white-space: nowrap;
  overflow-x: auto;

  ol {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    list-style: none;
    padding: 0;
    margin: 0;
  }

  li {
    display: flex;
    align-items: center;
  }

  .breadcrumb-separator {
    padding: 0 0.5rem;
  }

  .breadcrumb-admin-link {
    margin-left: 0.5rem;
  }

  .breadcrumb-link {
    color: $ocean-blue;
  }

  .breadcrumb-link.router-link-active {
    color: black;
    pointer-events: none;
  }
}

#right-side-icons {
  display: flex;
  align-items: stretch;
  padding-right: 0.5rem;
  padding-left: 0.5rem;

  :is(button, .button) {
    white-space: nowrap;
  }

  .icon {
    font-size: 1.3rem;
    padding: 0.5rem;

    &:hover {
      background-color: color.adjust($banner-background-color, $lightness: -5%);
    }
  }
}

#github-icon,
#docs-icon {
  text-decoration: none;
  color: black;
}

#login-button-wrapper {
  display: flex;
  align-items: center;
}

.current-user-dropdown {
  @include static-dropdown($open-on-hover: true, $orient-right: true);

  &:hover {
    background-color: color.adjust($banner-background-color, $lightness: -5%);
  }

  .dropdown-header {
    display: flex;
    align-items: center;

    padding: $padding;
    font-size: 1.3rem;
    height: $padding * 2 + ($breadcrumb-font-size * $line-height);

    white-space: nowrap;
    cursor: default;
  }

  .menu {
    padding: 0.5rem;
    min-width: 250px;
  }

  .greeting {
    font-size: 1.1rem;
    margin-bottom: 0.5rem;
  }

  .signed-in-as {
    font-size: 1.1rem;
  }

  .username {
    font-size: 1rem;
    font-weight: bold;
  }

  .superuser-link {
    margin-top: 0.5rem;
  }

  .sign-out-button-wrapper {
    display: flex;
    justify-content: flex-end;
    margin-top: 1rem;
  }
}

#welcome {
  width: 100%;
  height: 100%;

  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;

  .welcome-text {
    font-size: 1.75rem;
    margin-bottom: 0.25rem;
  }
}

#global-error-banner {
  z-index: 10;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  margin-left: auto;
  margin-right: auto;
  width: 90%;

  max-width: 700px;

  display: flex;
  justify-content: center;
  align-items: center;

  padding: 0.25rem 0.5rem;

  background-color: color.adjust(
    color.adjust($light-yellow, $saturation: -20%),
    $lightness: 10%
  );
  border: 1px solid $pebble-dark;
  border-top: none;
}

#global-api-errors {
  width: 100%;
}
</style>
<style lang="scss">
@use "sass:color";
@use "@/styles/colors.scss" as *;
@use "@/styles/global.scss" as *;

@use "sass:color";
@use "@/styles/colors.scss" as *;
@use "@/styles/global.scss" as *;

// Font Awesome 7 gives every icon the same width. Keep the natural widths.
:root {
  --fa-width: auto;
}

html {
  height: 100%;
}

body,
#app,
.app {
  margin: 0;
  padding: 0;
  height: 100%;
  width: 100%;
}
// TODO: define line height as variable

body,
input,
textarea {
  font-family: $font-family;
}

a {
  color: color.adjust($ocean-blue, $lightness: -10%);
  text-decoration: none;

  &:visited {
    color: revert;
  }
}

// Hides content visually while keeping it available to screen readers.
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  border: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
