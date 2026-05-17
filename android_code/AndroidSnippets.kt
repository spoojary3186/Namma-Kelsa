// Namma-Kelsa Android Project Deliverables
// ----------------------------------------
// Path: app/src/main/java/com/nammakelsa/data/api/ApiService.kt

interface ApiService {
    @POST("auth/login")
    suspend fun login(@Body request: LoginRequest): Response<AuthResponse>

    @POST("auth/register")
    suspend fun register(@Body request: RegisterRequest): Response<Unit>

    @GET("workers")
    suspend fun getWorkers(
        @Query("skill") skill: String?,
        @Query("available") available: Boolean?
    ): Response<List<WorkerDto>>

    @GET("workers/{id}")
    suspend fun getWorkerDetails(@Path("id") id: Int): Response<WorkerDetailsDto>

    @POST("workers")
    suspend fun createProfile(@Body worker: WorkerDto): Response<Unit>

    @PATCH("workers/availability")
    suspend fun updateAvailability(@Body status: AvailabilityRequest): Response<Unit>
}

// ----------------------------------------
// Path: app/src/main/java/com/nammakelsa/ui/worker/WorkerViewModel.kt

class WorkerViewModel(private val repository: WorkerRepository) : ViewModel() {
    private val _workers = MutableStateFlow<List<Worker>>(emptyList())
    val workers: StateFlow<List<Worker>> = _workers

    fun fetchWorkers(skill: String? = null) {
        viewModelScope.launch {
            val result = repository.getWorkers(skill)
            if (result.isSuccessful) {
                _workers.value = result.body() ?: emptyList()
            }
        }
    }
}

// ----------------------------------------
// Path: app/src/main/java/com/nammakelsa/data/db/AppDatabase.kt (For Local Caching)

@Database(entities = [WorkerEntity::class], version = 1)
abstract class AppDatabase : RoomDatabase() {
    abstract fun workerDao(): WorkerDao
}
