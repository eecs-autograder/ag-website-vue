import { APIErrorsExposed } from "./exposed_component_types/api_errors_exposed";
import { assert_not_null, SafePromise } from "./utils";
import { Ref } from "vue";

// utility error
export class DiffPrefixError extends Error {}

export function new_handle_api_errors_async(
  error_handler_func: (response: unknown) => void,
) {
  function decorator<TArgs extends unknown[], TReturn>(
    fn: (...args: TArgs) => Promise<TReturn>,
  ): (...args: TArgs) => SafePromise<TReturn | undefined> {
    const handler = async (...args: TArgs): Promise<TReturn | undefined> => {
      try {
        return await fn(...args);
      } catch (e) {
        error_handler_func(e);
        return undefined;
      }
    };
    return (...args: TArgs) =>
      handler(...args) as SafePromise<TReturn | undefined>;
  }
  return decorator;
}

export function new_make_error_handler_func(
  api_errors_ref: Ref<APIErrorsExposed | null>,
  scroll_into_view: boolean = false,
) {
  return function (response: unknown) {
    assert_not_null(api_errors_ref.value);
    api_errors_ref.value.show_errors_from_response(response);

    if (api_errors_ref.value.has_errors && scroll_into_view) {
      api_errors_ref.value.$el.scrollIntoView({ behavior: "smooth" });
    }
  };
}

export class GlobalErrorsSubject {
  static get_instance() {
    if (GlobalErrorsSubject.instance === null) {
      GlobalErrorsSubject.instance = new GlobalErrorsSubject();
    }
    return GlobalErrorsSubject.instance;
  }

  subscribe(observer: GlobalErrorsObserver) {
    this.subscribers.add(observer);
  }

  unsubscribe(observer: GlobalErrorsObserver) {
    this.subscribers.delete(observer);
  }

  report_error(error: unknown) {
    for (let subscriber of this.subscribers) {
      subscriber.handle_error(error);
    }
  }

  private static instance: GlobalErrorsSubject | null = null;

  private subscribers = new Set<GlobalErrorsObserver>();
}

export interface GlobalErrorsObserver {
  handle_error(error: unknown): void;
}

export function new_handle_global_errors_async<
  TArgs extends unknown[],
  TReturn,
>(
  fn: (...args: TArgs) => Promise<TReturn>,
): (...args: TArgs) => SafePromise<TReturn | undefined> {
  const handler = async (...args: TArgs): Promise<TReturn | undefined> => {
    try {
      return await fn(...args);
    } catch (e) {
      GlobalErrorsSubject.get_instance().report_error(e);
      return undefined;
    }
  };
  return (...args: TArgs) =>
    handler(...args) as SafePromise<TReturn | undefined>;
}
