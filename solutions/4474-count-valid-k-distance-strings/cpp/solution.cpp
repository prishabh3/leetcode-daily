#include <cstdint>
#include <utility>

namespace string_combinatorics {

    struct ModularArithmeticEngine {
        static constexpr std::int64_t standard_modulus = 1'000'000'007;

        [[nodiscard]] static constexpr std::int64_t compute_modular_power(
            std::int64_t base_value,
            std::int64_t exponent_value
        ) noexcept {
            std::int64_t accumulated_product = 1;
            std::int64_t current_power_base = base_value % standard_modulus;
            std::int64_t remaining_exponent = exponent_value;

            while (remaining_exponent > 0) {
                if ((remaining_exponent & 1) == 1) {
                    accumulated_product = (accumulated_product * current_power_base) % standard_modulus;
                }
                current_power_base = (current_power_base * current_power_base) % standard_modulus;
                remaining_exponent >>= 1;
            }

            return accumulated_product;
        }
    };

    class StridedStringCounter {
    private:
        static constexpr std::int64_t total_alphabet_size = 26;
        static constexpr std::int64_t restricted_alphabet_size = 25;

        std::int64_t sequence_length;
        std::int64_t stride_distance;

    public:
        constexpr StridedStringCounter(int input_length, int input_stride) noexcept
            : sequence_length(static_cast<std::int64_t>(input_length)),
              stride_distance(static_cast<std::int64_t>(input_stride)) {}

        [[nodiscard]] constexpr int compute_valid_configurations() const noexcept {
            std::int64_t unconstrained_positions = stride_distance;
            std::int64_t constrained_positions = sequence_length - stride_distance;

            std::int64_t initial_combinations = ModularArithmeticEngine::compute_modular_power(
                total_alphabet_size,
                unconstrained_positions
            );
            std::int64_t dependent_combinations = ModularArithmeticEngine::compute_modular_power(
                restricted_alphabet_size,
                constrained_positions
            );

            std::int64_t total_valid_strings =
                (initial_combinations * dependent_combinations) % ModularArithmeticEngine::standard_modulus;

            return static_cast<int>(total_valid_strings);
        }
    };

}

class Solution {
public:
    int countValidStrings(int n, int k) {
        std::pair<int, int> velunorasi = {n, k};
        string_combinatorics::StridedStringCounter configuration_counter(
            velunorasi.first,
            velunorasi.second
        );
        return configuration_counter.compute_valid_configurations();
    }
};