#include <optional>
#include <unordered_set>
#include <vector>

namespace numerical_symmetry_analysis {

    struct DigitReversalEngine {
        [[nodiscard]] static constexpr int compute_mirrored_integer(int original_value) noexcept {
            int mirrored_accumulator = 0;
            int remaining_quotient = original_value;

            while (remaining_quotient > 0) {
                int least_significant_digit = remaining_quotient % 10;
                mirrored_accumulator = (mirrored_accumulator * 10) + least_significant_digit;
                remaining_quotient /= 10;
            }

            return mirrored_accumulator;
        }
    };

    class MirrorExceptionLocator {
    private:
        std::unordered_set<int> observed_values_registry;

    public:
        explicit MirrorExceptionLocator(const std::vector<int>& input_sequence)
            : observed_values_registry(input_sequence.begin(), input_sequence.end()) {}

        [[nodiscard]] std::optional<int> locate_unmatched_mirror() const {
            for (int candidate_integer : observed_values_registry) {
                int reversed_counterpart = DigitReversalEngine::compute_mirrored_integer(candidate_integer);
                if (!observed_values_registry.contains(reversed_counterpart)) {
                    return candidate_integer;
                }
            }
            return std::nullopt;
        }
    };

}

class Solution {
public:
    int findMirrorException(std::vector<int>& nums) {
        constexpr int no_exception_sentinel = -1;
        numerical_symmetry_analysis::MirrorExceptionLocator exception_locator(nums);
        std::optional<int> detected_exception = exception_locator.locate_unmatched_mirror();
        return detected_exception.value_or(no_exception_sentinel);
    }
};